from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import get_settings
from db.session import get_db

router = APIRouter(prefix="/health", tags=["health"])


class HealthResponse(BaseModel):
    status: str
    service: str
    database: str
    timestamp: str
    ai_configured: bool


@router.get("", response_model=HealthResponse)
async def health_check(db: AsyncSession = Depends(get_db)) -> HealthResponse:
    settings = get_settings()
    db_status = "ok"
    try:
        await db.execute(text("SELECT 1"))
    except Exception:
        db_status = "error"

    key = settings.gemini_api_key.strip()
    ai_configured = bool(key and key != "MY_GEMINI_API_KEY")

    return HealthResponse(
        status="ok" if db_status == "ok" else "degraded",
        service="cubedsa-fastapi",
        database=db_status,
        timestamp=datetime.now(timezone.utc).isoformat(),
        ai_configured=ai_configured,
    )
