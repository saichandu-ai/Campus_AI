from datetime import datetime, timezone
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.db import get_db
from app.services.auth_service import get_current_user
from app.services.ws_manager import ws_manager

router = APIRouter(prefix="/api/collab", tags=["collaboration"])


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


async def _create_notification(
    user_id: int, notif_type: str, title: str, meta: str = ""
) -> None:
    now = _now()
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO collab_notifications (user_id, notif_type, title, meta, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)",
            (user_id, notif_type, title, meta, now),
        )
        notif_id = cur.lastrowid
    await ws_manager.send_to_user(
        user_id,
        {
            "type": "notification",
            "notification": {
                "id": notif_id,
                "notif_type": notif_type,
                "title": title,
                "meta": meta,
                "is_read": 0,
                "created_at": now,
            },
        },
    )


def _require_room_member(conn, room_id: int, user_id: int) -> dict:
    row = conn.execute(
        "SELECT role FROM room_members WHERE room_id = ? AND user_id = ?",
        (room_id, user_id),
    ).fetchone()
    if not row:
        raise HTTPException(status_code=403, detail="You must be a member of this study room.")
    return dict(row)


# ---------- SCHEMAS ----------


class CreateRoomRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    subject: str = Field(..., min_length=2, max_length=80)
    description: str = Field(default="", max_length=500)
    learning_goal: str = Field(default="", max_length=300)
    is_private: bool = False


class InviteRequest(BaseModel):
    user_id: int


class RespondRequest(BaseModel):
    action: Literal["accept", "reject"]


class MessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)


class SharedItemCreateRequest(BaseModel):
    item_type: Literal["note", "flashcards", "mindmap", "resource"]
    title: str = Field(..., min_length=1, max_length=160)
    content_json: str = Field(..., min_length=1, max_length=100000)
    can_edit: bool = True


class SharedItemUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=160)
    content_json: Optional[str] = Field(default=None, min_length=1, max_length=100000)


class CreateGroupRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    topic: str = Field(..., min_length=2, max_length=80)
    description: str = Field(default="", max_length=500)


class GroupPostRequest(BaseModel):
    post_type: Literal["discussion", "announcement"] = "discussion"
    title: str = Field(..., min_length=2, max_length=160)
    content: str = Field(..., min_length=2, max_length=5000)


class ReportRequest(BaseModel):
    target_type: Literal["post", "resource", "message"]
    target_id: int
    reason: str = Field(..., min_length=3, max_length=500)


class PublishResourceRequest(BaseModel):
    resource_type: Literal["note", "pdf", "flashcards", "mindmap"]
    title: str = Field(..., min_length=2, max_length=160)
    description: str = Field(default="", max_length=600)
    tags: str = Field(default="", max_length=200)
    content_json: str = Field(..., min_length=1, max_length=100000)
    is_public: bool = True


class ReactResourceRequest(BaseModel):
    reaction: Literal["like", "helpful", "bookmark"]


# ---------- PRESENCE ----------


@router.get("/presence")
def get_presence(current_user: dict = Depends(get_current_user)) -> dict:
    return {"online_user_ids": ws_manager.online_user_ids()}


# ---------- STUDY ROOMS ----------


@router.get("/rooms")
def list_rooms(current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        rooms = conn.execute(
            """
            SELECT r.*, u.name AS owner_name,
              EXISTS(SELECT 1 FROM room_members rm WHERE rm.room_id = r.id AND rm.user_id = ?) AS is_member,
              (SELECT COUNT(*) FROM room_members rm2 WHERE rm2.room_id = r.id) AS member_count,
              (SELECT status FROM room_requests rq WHERE rq.room_id = r.id AND rq.user_id = ? AND rq.status = 'pending' LIMIT 1) AS pending_status
            FROM study_rooms r
            JOIN users u ON u.id = r.owner_id
            ORDER BY r.id DESC
            """,
            (uid, uid),
        ).fetchall()

        result = []
        for r in rooms:
            d = dict(r)
            members = conn.execute(
                """
                SELECT u.id, u.name, u.major, rm.role
                FROM room_members rm
                JOIN users u ON u.id = rm.user_id
                WHERE rm.room_id = ?
                ORDER BY rm.role DESC, u.name ASC
                """,
                (d["id"],),
            ).fetchall()
            d["members"] = [dict(m) for m in members]
            result.append(d)

    return {"rooms": result}


@router.post("/rooms")
def create_room(req: CreateRoomRequest, current_user: dict = Depends(get_current_user)) -> dict:
    now = _now()
    uid = current_user["id"]
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO study_rooms (name, subject, description, learning_goal, is_private, owner_id, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                req.name.strip(),
                req.subject.strip(),
                req.description.strip(),
                req.learning_goal.strip(),
                1 if req.is_private else 0,
                uid,
                now,
            ),
        )
        room_id = cur.lastrowid
        conn.execute(
            "INSERT INTO room_members (room_id, user_id, role, joined_at) VALUES (?, ?, 'owner', ?)",
            (room_id, uid, now),
        )
        room = dict(conn.execute("SELECT * FROM study_rooms WHERE id = ?", (room_id,)).fetchone())
    return {"room": room}


@router.post("/rooms/{room_id}/join")
async def join_room(room_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    now = _now()
    with get_db() as conn:
        room = conn.execute("SELECT * FROM study_rooms WHERE id = ?", (room_id,)).fetchone()
        if not room:
            raise HTTPException(status_code=404, detail="Study room not found.")
        existing = conn.execute(
            "SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?",
            (room_id, uid),
        ).fetchone()
        if existing:
            return {"status": "already_member"}

        if room["is_private"]:
            pending = conn.execute(
                "SELECT id FROM room_requests WHERE room_id = ? AND user_id = ? AND status = 'pending'",
                (room_id, uid),
            ).fetchone()
            if pending:
                return {"status": "request_pending"}
            conn.execute(
                "INSERT INTO room_requests (room_id, user_id, request_type, status, created_by, created_at) VALUES (?, ?, 'join_request', 'pending', ?, ?)",
                (room_id, uid, uid, now),
            )
            owner_id = room["owner_id"]
            room_name = room["name"]
        else:
            conn.execute(
                "INSERT INTO room_members (room_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)",
                (room_id, uid, now),
            )
            return {"status": "joined"}

    await _create_notification(
        owner_id,
        "join_request",
        f"{current_user['name']} requested to join {room_name}",
        "Private room join request",
    )
    return {"status": "request_sent"}


@router.post("/rooms/{room_id}/leave")
def leave_room(room_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        room = conn.execute("SELECT owner_id FROM study_rooms WHERE id = ?", (room_id,)).fetchone()
        if not room:
            raise HTTPException(status_code=404, detail="Study room not found.")
        if room["owner_id"] == uid:
            raise HTTPException(status_code=400, detail="Room owners cannot leave; delete or manage the room instead.")
        conn.execute("DELETE FROM room_members WHERE room_id = ? AND user_id = ?", (room_id, uid))
    return {"status": "left"}


@router.post("/rooms/{room_id}/invite")
async def invite_to_room(
    room_id: int, req: InviteRequest, current_user: dict = Depends(get_current_user)
) -> dict:
    uid = current_user["id"]
    now = _now()
    with get_db() as conn:
        room = conn.execute("SELECT * FROM study_rooms WHERE id = ?", (room_id,)).fetchone()
        if not room:
            raise HTTPException(status_code=404, detail="Study room not found.")
        _require_room_member(conn, room_id, uid)
        target = conn.execute("SELECT id, name FROM users WHERE id = ?", (req.user_id,)).fetchone()
        if not target:
            raise HTTPException(status_code=404, detail="Target student not found.")
        already = conn.execute(
            "SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?",
            (room_id, req.user_id),
        ).fetchone()
        if already:
            return {"status": "already_member"}
        conn.execute(
            "INSERT INTO room_requests (room_id, user_id, request_type, status, created_by, created_at) VALUES (?, ?, 'invite', 'pending', ?, ?)",
            (room_id, req.user_id, uid, now),
        )
        room_name = room["name"]

    await _create_notification(
        req.user_id,
        "room_invite",
        f"{current_user['name']} invited you to {room_name}",
        "Study room invitation",
    )
    return {"status": "invited"}


@router.get("/requests")
def list_my_and_owned_requests(current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        incoming_invites = conn.execute(
            """
            SELECT rq.*, r.name AS room_name, r.subject, u.name AS sender_name
            FROM room_requests rq
            JOIN study_rooms r ON r.id = rq.room_id
            JOIN users u ON u.id = rq.created_by
            WHERE rq.user_id = ? AND rq.request_type = 'invite' AND rq.status = 'pending'
            """,
            (uid,),
        ).fetchall()
        owner_requests = conn.execute(
            """
            SELECT rq.*, r.name AS room_name, u.name AS requester_name, u.email AS requester_email
            FROM room_requests rq
            JOIN study_rooms r ON r.id = rq.room_id
            JOIN users u ON u.id = rq.user_id
            WHERE r.owner_id = ? AND rq.request_type = 'join_request' AND rq.status = 'pending'
            """,
            (uid,),
        ).fetchall()
    return {
        "invites": [dict(r) for r in incoming_invites],
        "join_requests": [dict(r) for r in owner_requests],
    }


@router.post("/requests/{req_id}/respond")
async def respond_to_request(
    req_id: int, req: RespondRequest, current_user: dict = Depends(get_current_user)
) -> dict:
    uid = current_user["id"]
    now = _now()
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT rq.*, r.owner_id, r.name AS room_name
            FROM room_requests rq
            JOIN study_rooms r ON r.id = rq.room_id
            WHERE rq.id = ?
            """,
            (req_id,),
        ).fetchone()
        if not row or row["status"] != "pending":
            raise HTTPException(status_code=404, detail="Pending request not found.")

        if row["request_type"] == "invite" and row["user_id"] != uid:
            raise HTTPException(status_code=403, detail="Only the invited student can respond.")
        if row["request_type"] == "join_request" and row["owner_id"] != uid:
            raise HTTPException(status_code=403, detail="Only the room owner can approve join requests.")

        new_status = "accepted" if req.action == "accept" else "rejected"
        conn.execute("UPDATE room_requests SET status = ? WHERE id = ?", (new_status, req_id))

        if new_status == "accepted":
            conn.execute(
                "INSERT OR IGNORE INTO room_members (room_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)",
                (row["room_id"], row["user_id"], now),
            )
            target_uid = row["user_id"] if row["request_type"] == "join_request" else row["created_by"]
            room_name = row["room_name"]
        else:
            target_uid = None
            room_name = row["room_name"]

    if target_uid:
        await _create_notification(
            target_uid,
            "room_update",
            f"Access approved for {room_name}",
            "You can now enter the study room",
        )
    return {"status": new_status}


@router.delete("/rooms/{room_id}/members/{member_id}")
def remove_room_member(
    room_id: int, member_id: int, current_user: dict = Depends(get_current_user)
) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        room = conn.execute("SELECT owner_id FROM study_rooms WHERE id = ?", (room_id,)).fetchone()
        if not room:
            raise HTTPException(status_code=404, detail="Study room not found.")
        if room["owner_id"] != uid:
            raise HTTPException(status_code=403, detail="Only the room owner can manage members.")
        if member_id == uid:
            raise HTTPException(status_code=400, detail="Owner cannot remove themselves.")
        conn.execute(
            "DELETE FROM room_members WHERE room_id = ? AND user_id = ?",
            (room_id, member_id),
        )
    return {"status": "removed"}


# ---------- ROOM CHAT ----------


@router.get("/rooms/{room_id}/messages")
def get_room_messages(room_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    with get_db() as conn:
        _require_room_member(conn, room_id, current_user["id"])
        rows = conn.execute(
            """
            SELECT m.*, u.name AS sender_name
            FROM room_messages m
            JOIN users u ON u.id = m.sender_id
            WHERE m.room_id = ?
            ORDER BY m.id ASC
            LIMIT 100
            """,
            (room_id,),
        ).fetchall()
    return {"messages": [dict(r) for r in rows]}


@router.post("/rooms/{room_id}/messages")
async def send_room_message(
    room_id: int, req: MessageRequest, current_user: dict = Depends(get_current_user)
) -> dict:
    now = _now()
    uid = current_user["id"]
    with get_db() as conn:
        _require_room_member(conn, room_id, uid)
        cur = conn.execute(
            "INSERT INTO room_messages (room_id, sender_id, content, created_at) VALUES (?, ?, ?, ?)",
            (room_id, uid, req.content.strip(), now),
        )
        msg_id = cur.lastrowid

    msg = {
        "id": msg_id,
        "room_id": room_id,
        "sender_id": uid,
        "sender_name": current_user["name"],
        "content": req.content.strip(),
        "created_at": now,
    }
    await ws_manager.broadcast_room(room_id, {"type": "room_message", "message": msg})
    return {"message": msg}


# ---------- 1-TO-1 DIRECT MESSAGES ----------


@router.get("/dm/unread")
def get_unread_dm_counts(current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT sender_id, COUNT(*) AS unread_count
            FROM direct_messages
            WHERE receiver_id = ? AND is_read = 0
            GROUP BY sender_id
            """,
            (uid,),
        ).fetchall()
    return {"unread": {str(r["sender_id"]): r["unread_count"] for r in rows}}


@router.get("/dm/{peer_id}")
def get_dm_history(peer_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        conn.execute(
            "UPDATE direct_messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0",
            (peer_id, uid),
        )
        rows = conn.execute(
            """
            SELECT dm.*, u.name AS sender_name
            FROM direct_messages dm
            JOIN users u ON u.id = dm.sender_id
            WHERE (dm.sender_id = ? AND dm.receiver_id = ?)
               OR (dm.sender_id = ? AND dm.receiver_id = ?)
            ORDER BY dm.id ASC
            LIMIT 100
            """,
            (uid, peer_id, peer_id, uid),
        ).fetchall()
    return {"messages": [dict(r) for r in rows]}


@router.post("/dm/{peer_id}")
async def send_dm(
    peer_id: int, req: MessageRequest, current_user: dict = Depends(get_current_user)
) -> dict:
    uid = current_user["id"]
    if uid == peer_id:
        raise HTTPException(status_code=400, detail="Cannot send direct message to yourself.")
    now = _now()
    with get_db() as conn:
        peer = conn.execute("SELECT id, name FROM users WHERE id = ?", (peer_id,)).fetchone()
        if not peer:
            raise HTTPException(status_code=404, detail="Recipient student not found.")
        cur = conn.execute(
            "INSERT INTO direct_messages (sender_id, receiver_id, content, is_read, created_at) VALUES (?, ?, ?, 0, ?)",
            (uid, peer_id, req.content.strip(), now),
        )
        msg_id = cur.lastrowid

    msg = {
        "id": msg_id,
        "sender_id": uid,
        "receiver_id": peer_id,
        "sender_name": current_user["name"],
        "content": req.content.strip(),
        "is_read": 0,
        "created_at": now,
    }
    await ws_manager.send_to_user(peer_id, {"type": "dm_message", "message": msg})
    await ws_manager.send_to_user(uid, {"type": "dm_message", "message": msg})
    await _create_notification(
        peer_id,
        "direct_message",
        f"New message from {current_user['name']}",
        req.content.strip()[:60],
    )
    return {"message": msg}


# ---------- COLLABORATIVE ROOM WORKSPACE ----------


@router.get("/rooms/{room_id}/shared")
def list_shared_items(room_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    with get_db() as conn:
        _require_room_member(conn, room_id, current_user["id"])
        rows = conn.execute(
            """
            SELECT s.*, owner.name AS owner_name, mod.name AS modified_by_name
            FROM shared_items s
            JOIN users owner ON owner.id = s.owner_id
            JOIN users mod ON mod.id = s.last_modified_by
            WHERE s.room_id = ?
            ORDER BY s.updated_at DESC
            """,
            (room_id,),
        ).fetchall()
    return {"items": [dict(r) for r in rows]}


@router.post("/rooms/{room_id}/shared")
async def share_item_in_room(
    room_id: int, req: SharedItemCreateRequest, current_user: dict = Depends(get_current_user)
) -> dict:
    uid = current_user["id"]
    now = _now()
    with get_db() as conn:
        _require_room_member(conn, room_id, uid)
        cur = conn.execute(
            """
            INSERT INTO shared_items (room_id, item_type, title, content_json, can_edit, owner_id, last_modified_by, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (room_id, req.item_type, req.title.strip(), req.content_json, 1 if req.can_edit else 0, uid, uid, now),
        )
        item_id = cur.lastrowid
        item = dict(
            conn.execute(
                """
                SELECT s.*, owner.name AS owner_name, mod.name AS modified_by_name
                FROM shared_items s
                JOIN users owner ON owner.id = s.owner_id
                JOIN users mod ON mod.id = s.last_modified_by
                WHERE s.id = ?
                """,
                (item_id,),
            ).fetchone()
        )
    await ws_manager.broadcast_room(room_id, {"type": "shared_update", "item": item})
    return {"item": item}


@router.put("/shared/{item_id}")
async def update_shared_item(
    item_id: int, req: SharedItemUpdateRequest, current_user: dict = Depends(get_current_user)
) -> dict:
    uid = current_user["id"]
    now = _now()
    with get_db() as conn:
        existing = conn.execute("SELECT * FROM shared_items WHERE id = ?", (item_id,)).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Shared item not found.")
        _require_room_member(conn, existing["room_id"], uid)
        if existing["owner_id"] != uid and not existing["can_edit"]:
            raise HTTPException(status_code=403, detail="This shared item is read-only.")

        new_title = req.title.strip() if req.title else existing["title"]
        new_content = req.content_json if req.content_json is not None else existing["content_json"]
        conn.execute(
            "UPDATE shared_items SET title = ?, content_json = ?, last_modified_by = ?, updated_at = ? WHERE id = ?",
            (new_title, new_content, uid, now, item_id),
        )
        item = dict(
            conn.execute(
                """
                SELECT s.*, owner.name AS owner_name, mod.name AS modified_by_name
                FROM shared_items s
                JOIN users owner ON owner.id = s.owner_id
                JOIN users mod ON mod.id = s.last_modified_by
                WHERE s.id = ?
                """,
                (item_id,),
            ).fetchone()
        )
    await ws_manager.broadcast_room(existing["room_id"], {"type": "shared_update", "item": item})
    return {"item": item}


# ---------- STUDENT COMMUNITY (GROUPS, POSTS, MODERATION, REPORTS) ----------


@router.get("/groups")
def list_groups(current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT g.*, u.name AS owner_name,
              EXISTS(SELECT 1 FROM group_members gm WHERE gm.group_id = g.id AND gm.user_id = ?) AS is_member,
              (SELECT COUNT(*) FROM group_members gm2 WHERE gm2.group_id = g.id) AS member_count
            FROM study_groups g
            JOIN users u ON u.id = g.owner_id
            ORDER BY g.id DESC
            """,
            (uid,),
        ).fetchall()
    return {"groups": [dict(r) for r in rows]}


@router.post("/groups")
def create_group(req: CreateGroupRequest, current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    now = _now()
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO study_groups (name, topic, description, owner_id, created_at) VALUES (?, ?, ?, ?, ?)",
            (req.name.strip(), req.topic.strip(), req.description.strip(), uid, now),
        )
        gid = cur.lastrowid
        conn.execute(
            "INSERT INTO group_members (group_id, user_id, role, joined_at) VALUES (?, ?, 'owner', ?)",
            (gid, uid, now),
        )
        group = dict(conn.execute("SELECT * FROM study_groups WHERE id = ?", (gid,)).fetchone())
    return {"group": group}


@router.post("/groups/{group_id}/join")
def join_group(group_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    now = _now()
    with get_db() as conn:
        grp = conn.execute("SELECT id FROM study_groups WHERE id = ?", (group_id,)).fetchone()
        if not grp:
            raise HTTPException(status_code=404, detail="Study group not found.")
        conn.execute(
            "INSERT OR IGNORE INTO group_members (group_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)",
            (group_id, uid, now),
        )
    return {"status": "joined"}


@router.post("/groups/{group_id}/leave")
def leave_group(group_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        grp = conn.execute("SELECT owner_id FROM study_groups WHERE id = ?", (group_id,)).fetchone()
        if not grp:
            raise HTTPException(status_code=404, detail="Study group not found.")
        if grp["owner_id"] == uid:
            raise HTTPException(status_code=400, detail="Group owner cannot leave their own group.")
        conn.execute("DELETE FROM group_members WHERE group_id = ? AND user_id = ?", (group_id, uid))
    return {"status": "left"}


@router.get("/groups/{group_id}/posts")
def list_group_posts(group_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    with get_db() as conn:
        posts = conn.execute(
            """
            SELECT p.*, u.name AS author_name, u.major AS author_major
            FROM group_posts p
            JOIN users u ON u.id = p.author_id
            WHERE p.group_id = ?
            ORDER BY p.id DESC
            """,
            (group_id,),
        ).fetchall()
    return {"posts": [dict(p) for p in posts]}


@router.post("/groups/{group_id}/posts")
async def create_group_post(
    group_id: int, req: GroupPostRequest, current_user: dict = Depends(get_current_user)
) -> dict:
    uid = current_user["id"]
    now = _now()
    with get_db() as conn:
        member = conn.execute(
            "SELECT role FROM group_members WHERE group_id = ? AND user_id = ?",
            (group_id, uid),
        ).fetchone()
        if not member:
            raise HTTPException(status_code=403, detail="Join the group before posting.")
        if req.post_type == "announcement" and member["role"] not in ("owner", "moderator"):
            raise HTTPException(status_code=403, detail="Only group owners or moderators can post announcements.")
        cur = conn.execute(
            "INSERT INTO group_posts (group_id, author_id, post_type, title, content, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (group_id, uid, req.post_type, req.title.strip(), req.content.strip(), now),
        )
        post_id = cur.lastrowid
        post = dict(
            conn.execute(
                "SELECT p.*, u.name AS author_name, u.major AS author_major FROM group_posts p JOIN users u ON u.id = p.author_id WHERE p.id = ?",
                (post_id,),
            ).fetchone()
        )
        other_members = conn.execute(
            "SELECT user_id FROM group_members WHERE group_id = ? AND user_id != ?",
            (group_id, uid),
        ).fetchall()

    if req.post_type == "announcement":
        for m in other_members:
            await _create_notification(
                m["user_id"],
                "announcement",
                f"Announcement: {req.title.strip()}",
                f"Posted by {current_user['name']}",
            )
    return {"post": post}


@router.delete("/posts/{post_id}")
def delete_group_post(post_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        post = conn.execute("SELECT * FROM group_posts WHERE id = ?", (post_id,)).fetchone()
        if not post:
            raise HTTPException(status_code=404, detail="Post not found.")
        grp = conn.execute("SELECT owner_id FROM study_groups WHERE id = ?", (post["group_id"],)).fetchone()
        if post["author_id"] != uid and (not grp or grp["owner_id"] != uid):
            raise HTTPException(status_code=403, detail="Not authorized to delete this post.")
        conn.execute("DELETE FROM group_posts WHERE id = ?", (post_id,))
    return {"status": "deleted"}


@router.post("/reports")
def submit_report(req: ReportRequest, current_user: dict = Depends(get_current_user)) -> dict:
    now = _now()
    with get_db() as conn:
        conn.execute(
            "INSERT INTO content_reports (reporter_id, target_type, target_id, reason, status, created_at) VALUES (?, ?, ?, ?, 'open', ?)",
            (current_user["id"], req.target_type, req.target_id, req.reason.strip(), now),
        )
    return {"status": "reported"}


# ---------- KNOWLEDGE SHARING ----------


@router.get("/resources")
def list_shared_resources(current_user: dict = Depends(get_current_user)) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT r.*, u.name AS author_name, u.major AS author_major,
              COALESCE(ri.liked, 0) AS liked_by_me,
              COALESCE(ri.helpful, 0) AS helpful_by_me,
              COALESCE(ri.bookmarked, 0) AS bookmarked_by_me
            FROM shared_resources r
            JOIN users u ON u.id = r.author_id
            LEFT JOIN resource_interactions ri ON ri.resource_id = r.id AND ri.user_id = ?
            WHERE r.is_public = 1 OR r.author_id = ?
            ORDER BY r.id DESC
            """,
            (uid, uid),
        ).fetchall()
    return {"resources": [dict(r) for r in rows]}


@router.post("/resources")
def publish_resource(
    req: PublishResourceRequest, current_user: dict = Depends(get_current_user)
) -> dict:
    now = _now()
    uid = current_user["id"]
    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO shared_resources (author_id, resource_type, title, description, tags, content_json, is_public, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                uid,
                req.resource_type,
                req.title.strip(),
                req.description.strip(),
                req.tags.strip(),
                req.content_json,
                1 if req.is_public else 0,
                now,
            ),
        )
        rid = cur.lastrowid
        resource = dict(
            conn.execute(
                "SELECT r.*, u.name AS author_name, u.major AS author_major FROM shared_resources r JOIN users u ON u.id = r.author_id WHERE r.id = ?",
                (rid,),
            ).fetchone()
        )
    return {"resource": resource}


@router.post("/resources/{resource_id}/react")
def react_to_resource(
    resource_id: int, req: ReactResourceRequest, current_user: dict = Depends(get_current_user)
) -> dict:
    uid = current_user["id"]
    with get_db() as conn:
        res = conn.execute("SELECT * FROM shared_resources WHERE id = ?", (resource_id,)).fetchone()
        if not res:
            raise HTTPException(status_code=404, detail="Shared resource not found.")
        inter = conn.execute(
            "SELECT * FROM resource_interactions WHERE resource_id = ? AND user_id = ?",
            (resource_id, uid),
        ).fetchone()
        liked = inter["liked"] if inter else 0
        helpful = inter["helpful"] if inter else 0
        bookmarked = inter["bookmarked"] if inter else 0

        if req.reaction == "like":
            liked = 0 if liked else 1
        elif req.reaction == "helpful":
            helpful = 0 if helpful else 1
        elif req.reaction == "bookmark":
            bookmarked = 0 if bookmarked else 1

        conn.execute(
            """
            INSERT INTO resource_interactions (resource_id, user_id, liked, helpful, bookmarked)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(resource_id, user_id) DO UPDATE SET liked = excluded.liked, helpful = excluded.helpful, bookmarked = excluded.bookmarked
            """,
            (resource_id, uid, liked, helpful, bookmarked),
        )
        likes_count = conn.execute(
            "SELECT COUNT(*) FROM resource_interactions WHERE resource_id = ? AND liked = 1",
            (resource_id,),
        ).fetchone()[0]
        helpful_count = conn.execute(
            "SELECT COUNT(*) FROM resource_interactions WHERE resource_id = ? AND helpful = 1",
            (resource_id,),
        ).fetchone()[0]
        conn.execute(
            "UPDATE shared_resources SET likes_count = ?, helpful_count = ? WHERE id = ?",
            (likes_count, helpful_count, resource_id),
        )
    return {
        "liked": bool(liked),
        "helpful": bool(helpful),
        "bookmarked": bool(bookmarked),
        "likes_count": likes_count,
        "helpful_count": helpful_count,
    }


@router.delete("/resources/{resource_id}")
def delete_resource(resource_id: int, current_user: dict = Depends(get_current_user)) -> dict:
    with get_db() as conn:
        res = conn.execute("SELECT author_id FROM shared_resources WHERE id = ?", (resource_id,)).fetchone()
        if not res:
            raise HTTPException(status_code=404, detail="Shared resource not found.")
        if res["author_id"] != current_user["id"]:
            raise HTTPException(status_code=403, detail="Only the original author can delete this resource.")
        conn.execute("DELETE FROM shared_resources WHERE id = ?", (resource_id,))
    return {"status": "deleted"}


# ---------- NOTIFICATIONS ----------


@router.get("/notifications")
def list_collab_notifications(current_user: dict = Depends(get_current_user)) -> dict:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM collab_notifications WHERE user_id = ? ORDER BY id DESC LIMIT 40",
            (current_user["id"],),
        ).fetchall()
    return {"notifications": [dict(r) for r in rows]}


@router.post("/notifications/{notif_id}/read")
def mark_collab_notification_read(
    notif_id: int, current_user: dict = Depends(get_current_user)
) -> dict:
    with get_db() as conn:
        conn.execute(
            "UPDATE collab_notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
            (notif_id, current_user["id"]),
        )
    return {"status": "read"}


@router.post("/notifications/read-all")
def mark_all_collab_notifications_read(current_user: dict = Depends(get_current_user)) -> dict:
    with get_db() as conn:
        conn.execute(
            "UPDATE collab_notifications SET is_read = 1 WHERE user_id = ?",
            (current_user["id"],),
        )
    return {"status": "all_read"}
