import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.configuration.settings import settings
from app.db import init_db
from app.routes.ai import router as ai_router
from app.routes.auth import router as auth_router
from app.routes.collab import router as collab_router
from app.routes.health import router as health_router
from app.routes.ws import router as ws_router

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Backend API for CampusAI — Your Learning. Your Goals. Your Growth.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    return response


app.include_router(health_router)
app.include_router(auth_router)
app.include_router(ai_router)
app.include_router(collab_router)
app.include_router(ws_router)


@app.get("/")
def root() -> dict[str, str]:
    return {
        "name": settings.app_name,
        "tagline": "Your Learning. Your Goals. Your Growth.",
        "docs": "/docs",
        "health": "/api/health",
    }
