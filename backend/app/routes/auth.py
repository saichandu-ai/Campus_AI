from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.db import get_db
from app.services.auth_service import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.services.rate_limit import rate_limit_auth

router = APIRouter(prefix="/api/auth", tags=["auth"])


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: str = Field(..., min_length=4, max_length=120)
    password: str = Field(..., min_length=6, max_length=128)
    major: str = Field(default="Computer Science", max_length=120)


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=120)
    password: str = Field(..., min_length=1, max_length=128)


@router.post("/register", dependencies=[Depends(rate_limit_auth)])
def register(req: RegisterRequest) -> dict:
    email = req.email.strip().lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise HTTPException(status_code=422, detail="Please provide a valid email address.")

    now = datetime.now(timezone.utc).isoformat()
    pw_hash = hash_password(req.password)

    with get_db() as conn:
        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        cur = conn.execute(
            "INSERT INTO users (name, email, password_hash, major, created_at) VALUES (?, ?, ?, ?, ?)",
            (req.name.strip(), email, pw_hash, req.major.strip() or "General Studies", now),
        )
        user_id = cur.lastrowid
        user = dict(
            conn.execute(
                "SELECT id, name, email, major, bio, created_at FROM users WHERE id = ?",
                (user_id,),
            ).fetchone()
        )

    token = create_access_token(user_id, email)
    return {"token": token, "user": user}


@router.post("/login", dependencies=[Depends(rate_limit_auth)])
def login(req: LoginRequest) -> dict:
    email = req.email.strip().lower()
    with get_db() as conn:
        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not row or not verify_password(req.password, row["password_hash"]):
            raise HTTPException(status_code=401, detail="Invalid email or password.")
        user = {
            "id": row["id"],
            "name": row["name"],
            "email": row["email"],
            "major": row["major"],
            "bio": row["bio"],
            "created_at": row["created_at"],
        }

    token = create_access_token(user["id"], user["email"])
    return {"token": token, "user": user}


@router.get("/me")
def me(current_user: dict = Depends(get_current_user)) -> dict:
    return {"user": current_user}


@router.get("/users")
def list_students(current_user: dict = Depends(get_current_user)) -> dict:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, name, email, major, bio FROM users WHERE id != ? ORDER BY name ASC",
            (current_user["id"],),
        ).fetchall()
    return {"users": [dict(r) for r in rows]}
