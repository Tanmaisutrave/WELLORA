"""
Chat REST endpoints and WebSocket handler.
Access control: only the student and assigned counsellor of a conversation may access it.
"""
from __future__ import annotations

import json
from typing import Dict, Optional

from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_token, create_ws_ticket
from app.dependencies.auth import get_current_user, require_student
from app.models.user import User, UserRole, CounsellorProfile
from app.models.chat import ChatConversation, ChatMessage, ConversationStatus
from app.schemas.chat import (
    SendMessageRequest, StartConversationRequest, UpdateConversationStatusRequest
)
from app.utils.helpers import now_iso

router = APIRouter(prefix="/chat", tags=["Chat"])


# ---------------------------------------------------------------------------
# Connection manager for WebSockets
# ---------------------------------------------------------------------------
class ConnectionManager:
    def __init__(self):
        # conversation_id → {user_id: WebSocket}
        self.active: Dict[int, Dict[int, WebSocket]] = {}

    async def connect(self, ws: WebSocket, conversation_id: int, user_id: int):
        await ws.accept()
        if conversation_id not in self.active:
            self.active[conversation_id] = {}
        self.active[conversation_id][user_id] = ws

    def disconnect(self, conversation_id: int, user_id: int):
        if conversation_id in self.active:
            self.active[conversation_id].pop(user_id, None)
            if not self.active[conversation_id]:
                del self.active[conversation_id]

    async def broadcast(self, conversation_id: int, message: dict, exclude_user_id: int | None = None):
        if conversation_id not in self.active:
            return
        for uid, ws in list(self.active[conversation_id].items()):
            if uid != exclude_user_id:
                try:
                    await ws.send_json(message)
                except Exception:
                    self.disconnect(conversation_id, uid)


manager = ConnectionManager()


# ---------------------------------------------------------------------------
# REST: Conversations
# ---------------------------------------------------------------------------
@router.get("/conversations")
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role == UserRole.STUDENT:
        sp = current_user.student_profile
        convs = db.execute(
            select(ChatConversation).where(ChatConversation.student_id == sp.id)
        ).scalars().all()
        return [_fmt_conv(c, current_user.role) for c in convs]
    elif current_user.role == UserRole.COUNSELLOR:
        cp = current_user.counsellor_profile
        convs = db.execute(
            select(ChatConversation).where(ChatConversation.counsellor_id == cp.id)
        ).scalars().all()
        return [_fmt_conv(c, current_user.role) for c in convs]
    else:
        convs = db.execute(select(ChatConversation)).scalars().all()
        return [_fmt_conv(c, current_user.role) for c in convs]


@router.post("/conversations", status_code=status.HTTP_201_CREATED)
def start_conversation(
    payload: StartConversationRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    sp = current_user.student_profile
    if not sp:
        raise HTTPException(status_code=404, detail="Student profile not found.")

    cp = db.get(CounsellorProfile, payload.counsellor_id)
    if not cp:
        raise HTTPException(status_code=404, detail="Counsellor not found.")

    # Check if an active/pending conversation already exists
    existing = db.execute(
        select(ChatConversation).where(
            ChatConversation.student_id == sp.id,
            ChatConversation.counsellor_id == cp.id,
            ChatConversation.status != ConversationStatus.CLOSED,
        )
    ).scalar_one_or_none()
    if existing:
        return _fmt_conv(existing, current_user.role)

    conv = ChatConversation(
        student_id=sp.id,
        counsellor_id=cp.id,
        status=ConversationStatus.PENDING,
        student_unread_count=0,
        counsellor_unread_count=0,
        created_at=now_iso(),
        updated_at=now_iso(),
    )
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return _fmt_conv(conv, current_user.role)


@router.get("/conversations/{conv_id}")
def get_conversation(
    conv_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_conv_or_403(conv_id, current_user, db)
    result = _fmt_conv(conv, current_user.role)
    result["messages"] = [_fmt_msg(m, db) for m in conv.messages]
    return result


@router.patch("/conversations/{conv_id}/status")
def update_conversation_status(
    conv_id: int,
    payload: UpdateConversationStatusRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_conv_or_403(conv_id, current_user, db)
    try:
        conv.status = ConversationStatus(payload.status)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid status: {payload.status}")
    conv.updated_at = now_iso()
    db.commit()
    return _fmt_conv(conv, current_user.role)


# ---------------------------------------------------------------------------
# REST: Messages
# ---------------------------------------------------------------------------
@router.get("/conversations/{conv_id}/messages")
def get_messages(
    conv_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_conv_or_403(conv_id, current_user, db)
    # Mark messages as read
    for msg in conv.messages:
        if msg.sender_id != current_user.id:
            msg.is_read = True
    # Reset unread counter
    if current_user.role == UserRole.STUDENT:
        conv.student_unread_count = 0
    else:
        conv.counsellor_unread_count = 0
    db.commit()
    return [_fmt_msg(m, db) for m in conv.messages]


@router.post("/conversations/{conv_id}/messages", status_code=status.HTTP_201_CREATED)
async def send_message(
    conv_id: int,
    payload: SendMessageRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_conv_or_403(conv_id, current_user, db)
    if conv.status == ConversationStatus.CLOSED:
        raise HTTPException(status_code=400, detail="Cannot send messages to a closed conversation.")

    ts = now_iso()
    msg = ChatMessage(
        conversation_id=conv.id,
        sender_id=current_user.id,
        sender_role=current_user.role.value,
        content=payload.content,
        is_read=False,
        created_at=ts,
    )
    db.add(msg)

    # Update conversation metadata
    conv.last_message = payload.content[:200]
    conv.last_message_time = ts
    if current_user.role == UserRole.STUDENT:
        conv.counsellor_unread_count += 1
        if conv.status == ConversationStatus.PENDING:
            conv.status = ConversationStatus.ACTIVE
    else:
        conv.student_unread_count += 1

    conv.updated_at = ts
    db.commit()
    db.refresh(msg)

    msg_data = _fmt_msg(msg, db)
    # Broadcast to WebSocket participants
    await manager.broadcast(conv.id, {"type": "message", "data": msg_data}, exclude_user_id=current_user.id)
    return msg_data


# ---------------------------------------------------------------------------
# WebSocket ticket (short-lived single-conversation credential)
# ---------------------------------------------------------------------------
class WsTicketRequest(BaseModel):
    conversation_id: int


@router.post("/ws-ticket")
def issue_ws_ticket(
    payload: WsTicketRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_conv_or_403(payload.conversation_id, current_user, db)
    ticket = create_ws_ticket(str(current_user.id), conv.id)
    return {"ticket": ticket, "expires_in": 60}


# ---------------------------------------------------------------------------
# WebSocket endpoint
# ---------------------------------------------------------------------------
@router.websocket("/ws/{conv_id}")
async def websocket_chat(
    websocket: WebSocket,
    conv_id: int,
    ticket: Optional[str] = None,
    token: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """
    Authenticated WebSocket connection.
    Prefers short-lived ?ticket= from POST /chat/ws-ticket; supports ?token= fallback.
    """
    raw_cred = ticket or token
    payload = decode_token(raw_cred) if raw_cred else None
    if not payload:
        await websocket.close(code=4001)
        return

    token_type = payload.get("type")
    if token_type == "ws_ticket":
        if payload.get("conv_id") != conv_id:
            await websocket.close(code=4003)
            return
    elif token_type != "access":
        await websocket.close(code=4001)
        return

    try:
        user_id = int(payload["sub"])
    except (KeyError, TypeError, ValueError):
        await websocket.close(code=4001)
        return

    # Validate access to this conversation
    conv = db.get(ChatConversation, conv_id)
    user = db.get(User, user_id)
    if not conv or not user or not user.is_active:
        await websocket.close(code=4004)
        return
    if not _user_in_conversation(conv, user):
        await websocket.close(code=4003)
        return

    await manager.connect(websocket, conv_id, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                parsed = json.loads(data)
            except (json.JSONDecodeError, TypeError):
                continue
            if not isinstance(parsed, dict):
                continue

            if parsed.get("type") == "message":
                content = parsed.get("content", "").strip()
                if not content:
                    continue

                db.expire_all()
                conv = db.get(ChatConversation, conv_id)
                user = db.get(User, user_id)
                if not conv or not user or conv.status == ConversationStatus.CLOSED:
                    continue
                ts = now_iso()
                msg = ChatMessage(
                    conversation_id=conv_id,
                    sender_id=user_id,
                    sender_role=user.role.value,
                    content=content,
                    is_read=False,
                    created_at=ts,
                )
                db.add(msg)
                conv.last_message = content[:200]
                conv.last_message_time = ts
                if user.role == UserRole.STUDENT:
                    conv.counsellor_unread_count += 1
                    if conv.status == ConversationStatus.PENDING:
                        conv.status = ConversationStatus.ACTIVE
                else:
                    conv.student_unread_count += 1
                conv.updated_at = ts
                db.commit()
                db.refresh(msg)

                msg_data = {
                    "type": "message",
                    "data": {
                        "id": msg.id,
                        "conversation_id": conv_id,
                        "sender_id": user_id,
                        "sender_name": user.name,
                        "sender_role": user.role.value,
                        "content": content,
                        "timestamp": ts,
                        "is_read": False,
                    }
                }
                await manager.broadcast(conv_id, msg_data)

            elif parsed.get("type") == "typing":
                await manager.broadcast(
                    conv_id,
                    {"type": "typing", "user_id": user_id},
                    exclude_user_id=user_id,
                )
    except WebSocketDisconnect:
        manager.disconnect(conv_id, user_id)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def _get_conv_or_403(conv_id: int, user: User, db: Session) -> ChatConversation:
    conv = db.get(ChatConversation, conv_id)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    if not _user_in_conversation(conv, user):
        raise HTTPException(status_code=403, detail="Access denied to this conversation.")
    return conv


def _user_in_conversation(conv: ChatConversation, user: User) -> bool:
    if user.role == UserRole.ADMIN:
        return True
    if user.role == UserRole.STUDENT:
        sp = user.student_profile
        return sp is not None and conv.student_id == sp.id
    if user.role == UserRole.COUNSELLOR:
        cp = user.counsellor_profile
        return cp is not None and conv.counsellor_id == cp.id
    return False


def _fmt_msg(msg: ChatMessage, db: Session) -> dict:
    sender = db.get(User, msg.sender_id)
    return {
        "id": msg.id,
        "conversation_id": msg.conversation_id,
        "sender_id": msg.sender_id,
        "sender_name": sender.name if sender else "Unknown",
        "sender_role": msg.sender_role,
        "content": msg.content,
        "timestamp": msg.created_at,
        "is_read": msg.is_read,
    }


def _fmt_conv(conv: ChatConversation, viewer_role: UserRole) -> dict:
    unread = conv.student_unread_count if viewer_role == UserRole.STUDENT else conv.counsellor_unread_count
    student_name = conv.student.user.name if conv.student and conv.student.user else ""
    counsellor_name = conv.counsellor.user.name if conv.counsellor and conv.counsellor.user else ""
    return {
        "id": conv.id,
        "student_id": conv.student_id,
        "counsellor_id": conv.counsellor_id,
        "student_name": student_name,
        "counsellor_name": counsellor_name,
        "status": conv.status.value,
        "last_message": conv.last_message,
        "last_message_time": conv.last_message_time,
        "unread_count": unread,
        "created_at": str(conv.created_at),
    }
