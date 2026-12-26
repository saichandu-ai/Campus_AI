import os
from pathlib import Path
from dotenv import load_dotenv
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent.parent.parent
load_dotenv(BASE_DIR / ".env", override=True)


class Settings(BaseModel):
    app_name: str = "CampusAI API"
    app_version: str = "1.0.0"
    environment: str = os.getenv("ENVIRONMENT", "development").strip().lower()
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "").strip()
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"
    gemini_timeout_seconds: float = float(os.getenv("GEMINI_TIMEOUT_SECONDS", "30"))
    cors_origins: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "https://my-campusai.vercel.app,https://campus-ai-rho-gold.vercel.app,http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
        ).split(",")
        if origin.strip()
    ]

    @property
    def is_gemini_configured(self) -> bool:
        key = self.gemini_api_key
        if not key:
            return False
        placeholders = {"your_gemini_api_key_here", "your-api-key", "changeme"}
        return key.lower() not in placeholders


settings = Settings()
