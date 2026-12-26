from collections import defaultdict
from fastapi import WebSocket


class ConnectionManager:
    def __init__(self) -> None:
        self.user_sockets: dict[int, set[WebSocket]] = defaultdict(set)
        self.room_sockets: dict[int, set[WebSocket]] = defaultdict(set)

    async def connect(self, user_id: int, ws: WebSocket) -> None:
        await ws.accept()
        self.user_sockets[user_id].add(ws)
        await self.broadcast_presence()

    async def disconnect(self, user_id: int, ws: WebSocket) -> None:
        self.user_sockets[user_id].discard(ws)
        if not self.user_sockets[user_id]:
            self.user_sockets.pop(user_id, None)
        for room_id in list(self.room_sockets.keys()):
            self.room_sockets[room_id].discard(ws)
            if not self.room_sockets[room_id]:
                self.room_sockets.pop(room_id, None)
        await self.broadcast_presence()

    def join_room_channel(self, room_id: int, ws: WebSocket) -> None:
        self.room_sockets[room_id].add(ws)

    def leave_room_channel(self, room_id: int, ws: WebSocket) -> None:
        self.room_sockets[room_id].discard(ws)

    def online_user_ids(self) -> list[int]:
        return list(self.user_sockets.keys())

    async def send_to_user(self, user_id: int, payload: dict) -> None:
        sockets = list(self.user_sockets.get(user_id, set()))
        for ws in sockets:
            try:
                await ws.send_json(payload)
            except Exception:
                self.user_sockets[user_id].discard(ws)

    async def broadcast_room(self, room_id: int, payload: dict) -> None:
        sockets = list(self.room_sockets.get(room_id, set()))
        for ws in sockets:
            try:
                await ws.send_json(payload)
            except Exception:
                self.room_sockets[room_id].discard(ws)

    async def broadcast_presence(self) -> None:
        payload = {"type": "presence", "online_user_ids": self.online_user_ids()}
        for uid in list(self.user_sockets.keys()):
            await self.send_to_user(uid, payload)


ws_manager = ConnectionManager()
