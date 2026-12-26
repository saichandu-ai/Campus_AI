from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from app.db import get_db
from app.services.auth_service import get_ws_user
from app.services.ws_manager import ws_manager

router = APIRouter(tags=["websocket"])


@router.websocket("/api/ws")
async def websocket_endpoint(ws: WebSocket, token: str = Query(...)) -> None:
    user = get_ws_user(token)
    if not user:
        await ws.close(code=4401)
        return

    user_id = user["id"]
    await ws_manager.connect(user_id, ws)
    try:
        while True:
            data = await ws.receive_json()
            event_type = data.get("type")

            if event_type == "subscribe_room":
                room_id = int(data.get("room_id", 0))
                if room_id:
                    with get_db() as conn:
                        member = conn.execute(
                            "SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?",
                            (room_id, user_id),
                        ).fetchone()
                    if member:
                        ws_manager.join_room_channel(room_id, ws)

            elif event_type == "unsubscribe_room":
                room_id = int(data.get("room_id", 0))
                if room_id:
                    ws_manager.leave_room_channel(room_id, ws)

            elif event_type == "typing":
                is_typing = bool(data.get("is_typing", False))
                if data.get("room_id"):
                    room_id = int(data["room_id"])
                    await ws_manager.broadcast_room(
                        room_id,
                        {
                            "type": "typing",
                            "room_id": room_id,
                            "user_id": user_id,
                            "user_name": user["name"],
                            "is_typing": is_typing,
                        },
                    )
                elif data.get("to_user_id"):
                    peer_id = int(data["to_user_id"])
                    await ws_manager.send_to_user(
                        peer_id,
                        {
                            "type": "typing",
                            "from_user_id": user_id,
                            "user_name": user["name"],
                            "is_typing": is_typing,
                        },
                    )
    except WebSocketDisconnect:
        await ws_manager.disconnect(user_id, ws)
    except Exception:
        await ws_manager.disconnect(user_id, ws)
