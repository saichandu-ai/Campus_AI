from fastapi import APIRouter
from app.configuration.settings import settings
from app.db import get_db
from app.models.schemas import HealthResponse

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    configured = settings.is_gemini_configured
    db_status = "ok"
    try:
        with get_db() as conn:
            conn.execute("SELECT 1").fetchone()
    except Exception:
        db_status = "error"

    return HealthResponse(
        status="ok" if db_status == "ok" else "degraded",
        app_name=settings.app_name,
        version=settings.app_version,
        environment=settings.environment,
        database=db_status,
        mode="live" if configured else "demo",
        gemini_configured=configured,
        model=settings.gemini_model,
    )
