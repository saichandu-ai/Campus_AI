import unittest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.main import app
from app.services.rate_limit import SlidingWindowRateLimiter


class CampusAIStage9Tests(unittest.TestCase):
    def test_health_and_security_headers(self):
        with TestClient(app) as client:
            res = client.get("/api/health")
            self.assertEqual(res.status_code, 200)
            body = res.json()
            self.assertEqual(body["status"], "ok")
            self.assertEqual(body["database"], "ok")
            self.assertIn(body["mode"], ("live", "demo"))
            self.assertEqual(res.headers.get("X-Content-Type-Options"), "nosniff")
            self.assertEqual(res.headers.get("X-Frame-Options"), "DENY")

    def test_rate_limiter_enforces_limit(self):
        limiter = SlidingWindowRateLimiter(max_requests=2, window_seconds=60)
        limiter.check("test-ip")
        limiter.check("test-ip")
        with self.assertRaises(HTTPException) as ctx:
            limiter.check("test-ip")
        self.assertEqual(ctx.exception.status_code, 429)

    def test_ai_endpoints_and_validation(self):
        with TestClient(app) as client:
            self.assertEqual(
                client.post("/api/ai/chat", json={"message": "Explain OOP", "mode": "learn"}).status_code,
                200,
            )
            self.assertEqual(
                client.post(
                    "/api/ai/plan",
                    json={"learning_goal": "Python", "days": 2, "daily_hours": 1.5, "skill_level": "Beginner"},
                ).status_code,
                200,
            )
            self.assertEqual(
                client.post("/api/ai/mindmap", json={"topic": "AIML"}).status_code,
                200,
            )
            self.assertEqual(
                client.post(
                    "/api/ai/flashcards",
                    json={"topic": "DBMS", "difficulty": "Beginner", "num_cards": 3},
                ).status_code,
                200,
            )
            self.assertEqual(
                client.post(
                    "/api/ai/study-material",
                    json={"topic": "Operating Systems", "material_type": "concise_notes"},
                ).status_code,
                200,
            )
            self.assertEqual(
                client.post(
                    "/api/ai/document/extract",
                    files={"file": ("bad.exe", b"MZ", "application/octet-stream")},
                ).status_code,
                400,
            )

    def test_two_account_permissions_and_websocket(self):
        with TestClient(app) as client:
            self.assertEqual(client.get("/api/collab/rooms").status_code, 401)
            r1 = client.post("/api/auth/login", json={"email": "alice_test@campus.edu", "password": "password123"})
            if r1.status_code != 200:
                r1 = client.post(
                    "/api/auth/register",
                    json={"name": "Alice", "email": "alice_test@campus.edu", "password": "password123", "major": "CS"},
                )
            r2 = client.post("/api/auth/login", json={"email": "bob_test@campus.edu", "password": "password123"})
            if r2.status_code != 200:
                r2 = client.post(
                    "/api/auth/register",
                    json={"name": "Bob", "email": "bob_test@campus.edu", "password": "password123", "major": "Math"},
                )
            t1 = {"Authorization": f"Bearer {r1.json()['token']}"}
            t2 = {"Authorization": f"Bearer {r2.json()['token']}"}

            room = client.post(
                "/api/collab/rooms",
                json={"name": "Stage 9 Security Room", "subject": "Security", "is_private": True},
                headers=t1,
            ).json()["room"]
            self.assertEqual(
                client.get(f"/api/collab/rooms/{room['id']}/messages", headers=t2).status_code,
                403,
            )

            with client.websocket_connect(f"/api/ws?token={r1.json()['token']}") as ws:
                msg = ws.receive_json()
                self.assertEqual(msg["type"], "presence")


if __name__ == "__main__":
    unittest.main()
