"""
Self-help resources and self-help activities.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_admin
from app.models.resource import Resource, SelfHelpActivity
from app.schemas.resource import CreateResourceRequest
from app.utils.helpers import now_iso

router = APIRouter(prefix="/resources", tags=["Resources"])


def _fmt_resource(r: Resource) -> dict:
    return {
        "id": r.id,
        "title": r.title,
        "description": r.description,
        "category": r.category.value,
        "type": r.resource_type.value,
        "author": r.author,
        "read_time": r.read_time_minutes,
        "url": r.url,
        "tags": r.tags or [],
        "published_at": r.published_at,
        "is_featured": r.is_featured,
    }


def _fmt_activity(a: SelfHelpActivity) -> dict:
    return {
        "id": a.id,
        "title": a.title,
        "description": a.description,
        "category": a.category.value,
        "duration": a.duration_minutes,
        "difficulty": a.difficulty.value,
        "instructions": a.instructions or [],
        "benefits": a.benefits or [],
        "tags": a.tags or [],
    }


@router.get("/")
def list_resources(
    category: str = "",
    resource_type: str = "",
    search: str = "",
    featured_only: bool = False,
    page: int = 1,
    page_size: int = 20,
    db: Session = Depends(get_db),
):
    q = select(Resource).where(Resource.is_active == True)
    if category:
        q = q.where(Resource.category == category)
    if resource_type:
        q = q.where(Resource.resource_type == resource_type)
    if search:
        q = q.where(Resource.title.ilike(f"%{search}%") | Resource.description.ilike(f"%{search}%"))
    if featured_only:
        q = q.where(Resource.is_featured == True)

    total = db.execute(select(func.count()).select_from(q.subquery())).scalar_one()
    items = db.execute(q.order_by(Resource.published_at.desc()).offset((page - 1) * page_size).limit(page_size)).scalars().all()
    return {"items": [_fmt_resource(r) for r in items], "total": total, "page": page, "page_size": page_size}


@router.get("/self-help")
def list_self_help(
    category: str = "",
    difficulty: str = "",
    db: Session = Depends(get_db),
):
    q = select(SelfHelpActivity).where(SelfHelpActivity.is_active == True)
    if category:
        q = q.where(SelfHelpActivity.category == category)
    if difficulty:
        q = q.where(SelfHelpActivity.difficulty == difficulty)
    items = db.execute(q).scalars().all()
    return [_fmt_activity(a) for a in items]


@router.get("/self-help/{activity_id}")
def get_self_help_activity(activity_id: int, db: Session = Depends(get_db)):
    a = db.get(SelfHelpActivity, activity_id)
    if not a or not a.is_active:
        raise HTTPException(status_code=404, detail="Activity not found.")
    return _fmt_activity(a)


@router.get("/{resource_id}")
def get_resource(resource_id: int, db: Session = Depends(get_db)):
    r = db.get(Resource, resource_id)
    if not r or not r.is_active:
        raise HTTPException(status_code=404, detail="Resource not found.")
    return _fmt_resource(r)


@router.post("/", dependencies=[Depends(require_admin)], status_code=status.HTTP_201_CREATED)
def create_resource(payload: CreateResourceRequest, db: Session = Depends(get_db)):
    from app.models.resource import ResourceCategory, ResourceType
    r = Resource(
        title=payload.title, description=payload.description,
        category=ResourceCategory(payload.category),
        resource_type=ResourceType(payload.resource_type),
        author=payload.author, read_time_minutes=payload.read_time_minutes,
        url=payload.url, tags=payload.tags, published_at=payload.published_at,
        is_featured=payload.is_featured, is_active=True,
        created_at=now_iso(), updated_at=now_iso(),
    )
    db.add(r)
    db.commit()
    db.refresh(r)
    return _fmt_resource(r)


@router.delete("/{resource_id}", dependencies=[Depends(require_admin)])
def delete_resource(resource_id: int, db: Session = Depends(get_db)):
    r = db.get(Resource, resource_id)
    if not r:
        raise HTTPException(status_code=404, detail="Resource not found.")
    r.is_active = False
    db.commit()
    return {"message": "Resource archived."}
