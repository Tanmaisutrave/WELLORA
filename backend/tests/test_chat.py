"""
Tests for chat access control.
"""
from tests.conftest import get_token, auth_headers
from app.models.chat import ChatConversation, ConversationStatus
from app.utils.helpers import now_iso


class TestChatAccessControl:
    def _create_conversation(self, db, sp, cp) -> ChatConversation:
        conv = ChatConversation(
            student_id=sp.id, counsellor_id=cp.id,
            status=ConversationStatus.ACTIVE,
            student_unread_count=0, counsellor_unread_count=0,
            created_at=now_iso(), updated_at=now_iso(),
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)
        return conv

    def test_student_can_access_own_conversation(self, client, student_user, counsellor_user, db):
        s_user, sp = student_user
        _, cp = counsellor_user
        conv = self._create_conversation(db, sp, cp)

        token = get_token(client, s_user.email, "Student@1234")
        resp = client.get(f"/api/v1/chat/conversations/{conv.id}", headers=auth_headers(token))
        assert resp.status_code == 200

    def test_student_cannot_access_other_conversation(self, client, student_user, student_user_2, counsellor_user, db):
        _, sp2 = student_user_2
        _, cp = counsellor_user
        conv = self._create_conversation(db, sp2, cp)

        s1, _ = student_user
        token = get_token(client, s1.email, "Student@1234")
        resp = client.get(f"/api/v1/chat/conversations/{conv.id}", headers=auth_headers(token))
        assert resp.status_code == 403

    def test_counsellor_can_access_own_conversation(self, client, student_user, counsellor_user, db):
        _, sp = student_user
        c_user, cp = counsellor_user
        conv = self._create_conversation(db, sp, cp)

        token = get_token(client, c_user.email, "Counsel@1234")
        resp = client.get(f"/api/v1/chat/conversations/{conv.id}", headers=auth_headers(token))
        assert resp.status_code == 200

    def test_student_can_send_message(self, client, student_user, counsellor_user, db):
        s_user, sp = student_user
        _, cp = counsellor_user
        conv = self._create_conversation(db, sp, cp)

        token = get_token(client, s_user.email, "Student@1234")
        resp = client.post(
            f"/api/v1/chat/conversations/{conv.id}/messages",
            headers=auth_headers(token),
            json={"content": "Hello, I need some support."},
        )
        assert resp.status_code == 201
        assert resp.json()["content"] == "Hello, I need some support."

    def test_ws_ticket_scoped_and_enforced(self, client, student_user, student_user_2, counsellor_user, db):
        s_user, sp = student_user
        s2_user, _ = student_user_2
        _, cp = counsellor_user
        conv = self._create_conversation(db, sp, cp)

        token = get_token(client, s_user.email, "Student@1234")
        ticket_resp = client.post(
            "/api/v1/chat/ws-ticket",
            headers=auth_headers(token),
            json={"conversation_id": conv.id},
        )
        assert ticket_resp.status_code == 200
        ticket = ticket_resp.json()["ticket"]
        assert ticket

        # Other student cannot mint a ticket for someone else's conversation
        other_token = get_token(client, s2_user.email, "Student@1234")
        forbidden_resp = client.post(
            "/api/v1/chat/ws-ticket",
            headers=auth_headers(other_token),
            json={"conversation_id": conv.id},
        )
        assert forbidden_resp.status_code == 403

        # WebSocket connection succeeds with short-lived ticket and echoes saved message
        with client.websocket_connect(f"/api/v1/chat/ws/{conv.id}?ticket={ticket}") as ws:
            ws.send_json({"type": "message", "content": "WS ticket hello"})
            frame = ws.receive_json()
            assert frame["type"] == "message"
            assert frame["data"]["content"] == "WS ticket hello"
            assert frame["data"]["sender_role"] == "student"
