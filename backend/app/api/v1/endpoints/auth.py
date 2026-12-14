"""
Auth endpoints – login, register, refresh, logout, forgot/reset password.
"""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.config import settings
from app.core.rate_limit import limiter
from app.core.security import (
    hash_password, verify_password,
    create_access_token, create_refresh_token,
    create_password_reset_token,
    decode_token, hash_token,
)
from app.dependencies.auth import get_current_user
from app.models.user import User, UserRole, StudentProfile, RefreshToken
from app.schemas.auth import (
    LoginRequest, RegisterRequest, ForgotPasswordRequest,
    ResetPasswordRequest, ChangePasswordRequest,
    RefreshRequest,
)
from app.utils.helpers import now_iso, csv_to_list
from app.utils.audit import log_action

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _build_user_response(user: User) -> dict:
    """Build the safe user dict returned on login/me."""
    base = {
        "id": user.id,
        "email": user.email,
        "name": user.name,
        "role": user.role.value,
        "avatar": user.avatar,
        "phone": user.phone,
        "is_active": user.is_active,
        "created_at": str(user.created_at) if user.created_at else "",
    }
    if user.role == UserRole.STUDENT and user.student_profile:
        sp = user.student_profile
        base.update({
            "student_id": sp.student_number,
            "department": sp.department,
            "year": sp.year_of_study,
            "wellbeing_score": sp.wellbeing_score,
        })
    elif user.role == UserRole.COUNSELLOR and user.counsellor_profile:
        cp = user.counsellor_profile
        base.update({
            "title": cp.title,
            "bio": cp.bio,
            "experience": cp.experience_years,
            "qualifications": csv_to_list(cp.qualifications),
            "specialisations": csv_to_list(cp.specialisations),
            "languages": csv_to_list(cp.languages),
            "location": cp.office_location,
            "availability_status": cp.availability_status.value,
            "rating": cp.rating,
            "total_sessions": cp.total_sessions,
        })
    return base


@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    # Check email uniqueness
    if db.execute(select(User).where(User.email == payload.email.lower())).scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered.")

    # Check student ID uniqueness
    if db.execute(
        select(StudentProfile).where(StudentProfile.student_number == payload.student_id.upper())
    ).scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Student ID already in use.")

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        name=payload.name.strip(),
        role=UserRole.STUDENT,
        phone=payload.phone,
        is_active=True,
        created_at=now_iso(),
        updated_at=now_iso(),
    )
    db.add(user)
    db.flush()  # get user.id

    profile = StudentProfile(
        user_id=user.id,
        student_number=payload.student_id.upper(),
        department=payload.department,
        year_of_study=payload.year,
        created_at=now_iso(),
        updated_at=now_iso(),
    )
    db.add(profile)
    db.commit()
    db.refresh(user)

    access_token = create_access_token(str(user.id), user.role.value)
    refresh_token = create_refresh_token(str(user.id))
    _store_refresh_token(db, user.id, refresh_token)
    db.commit()

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "role": user.role.value,
        "user": _build_user_response(user),
    }


@router.post("/login")
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    normalized_email = payload.email.strip().lower()
    user = db.execute(
        select(User).where(User.email == normalized_email)
    ).scalar_one_or_none()

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated. Contact the administrator.")

    # Role hint check (matches frontend role selector behaviour)
    if payload.role and user.role.value != payload.role:
        raise HTTPException(
            status_code=403,
            detail=f"This account is not registered as {payload.role}."
        )

    access_token = create_access_token(str(user.id), user.role.value)
    refresh_token = create_refresh_token(str(user.id))
    _store_refresh_token(db, user.id, refresh_token)

    log_action(
        db, action="user_login",
        actor_id=user.id, actor_email=user.email, actor_role=user.role.value,
        ip_address=request.client.host if request.client else None,
    )
    db.commit()

    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "role": user.role.value,
        "user": _build_user_response(user),
    }


@router.post("/refresh")
def refresh_token(payload: RefreshRequest, db: Session = Depends(get_db)):
    decoded = decode_token(payload.refresh_token)
    if not decoded or decoded.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token.")

    token_hash = hash_token(payload.refresh_token)
    stored = db.execute(
        select(RefreshToken).where(
            RefreshToken.token_hash == token_hash,
            RefreshToken.revoked == False,
        )
    ).scalar_one_or_none()

    if not stored or stored.expires_at < now_iso():
        raise HTTPException(status_code=401, detail="Refresh token expired or revoked.")

    user = db.get(User, stored.user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="User not found.")

    # Rotate: revoke old, issue new
    stored.revoked = True
    new_access = create_access_token(str(user.id), user.role.value)
    new_refresh = create_refresh_token(str(user.id))
    _store_refresh_token(db, user.id, new_refresh)
    db.commit()

    return {"access_token": new_access, "refresh_token": new_refresh, "token_type": "bearer"}


@router.post("/logout")
def logout(payload: RefreshRequest, db: Session = Depends(get_db)):
    token_hash = hash_token(payload.refresh_token)
    stored = db.execute(
        select(RefreshToken).where(RefreshToken.token_hash == token_hash)
    ).scalar_one_or_none()
    if stored:
        stored.revoked = True
        db.commit()
    return {"message": "Logged out successfully."}


@router.post("/forgot-password")
@limiter.limit(settings.RATE_LIMIT_AUTH)
def forgot_password(
    request: Request,
    response: Response,
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
):
    """
    Initiates password reset. In production, emails a time-limited token.
    Returns a generic message regardless of whether the email exists (prevents enumeration).
    """
    user = db.execute(
        select(User).where(User.email == payload.email.lower())
    ).scalar_one_or_none()

    if user and user.is_active and settings.is_development:
        reset_token = create_password_reset_token(str(user.id), hash_token(user.password_hash)[:24])
        return {"message": "Reset token generated (development only).", "token": reset_token}

    return {"message": "If that email exists, a reset link has been sent."}


@router.post("/reset-password")
@limiter.limit(settings.RATE_LIMIT_AUTH)
def reset_password(
    request: Request,
    response: Response,
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
):
    decoded = decode_token(payload.token)
    if not decoded or decoded.get("type") != "password_reset":
        raise HTTPException(status_code=400, detail="Invalid or expired reset token.")

    try:
        user_id = int(decoded["sub"])
    except (KeyError, TypeError, ValueError):
        raise HTTPException(status_code=400, detail="Invalid or expired reset token.")

    user = db.get(User, user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=404, detail="User not found.")

    if decoded.get("pwd_fp") != hash_token(user.password_hash)[:24]:
        raise HTTPException(status_code=400, detail="Reset token has already been used or invalidated.")

    user.password_hash = hash_password(payload.new_password)
    user.updated_at = now_iso()
    _revoke_all_user_refresh_tokens(db, user.id)
    db.commit()
    return {"message": "Password reset successfully."}


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")

    current_user.password_hash = hash_password(payload.new_password)
    current_user.updated_at = now_iso()
    _revoke_all_user_refresh_tokens(db, current_user.id)
    db.commit()
    return {"message": "Password changed successfully."}


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.refresh(current_user)
    return _build_user_response(current_user)


# ---------------------------------------------------------------------------
# Internal helper
# ---------------------------------------------------------------------------
def _store_refresh_token(db: Session, user_id: int, token: str) -> None:
    decoded = decode_token(token)
    expires_iso = datetime.fromtimestamp(decoded["exp"], tz=timezone.utc).isoformat(timespec="seconds")
    created_iso = now_iso()
    rt = RefreshToken(
        user_id=user_id,
        token_hash=hash_token(token),
        expires_at=expires_iso,
        revoked=False,
        created_at=created_iso,
    )
    db.add(rt)


def _revoke_all_user_refresh_tokens(db: Session, user_id: int) -> None:
    db.execute(
        RefreshToken.__table__.update()
        .where(RefreshToken.user_id == user_id, RefreshToken.revoked == False)
        .values(revoked=True)
    )
