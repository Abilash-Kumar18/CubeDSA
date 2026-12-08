from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ApiException
from app.dependencies import get_current_session_id, get_current_user
from app.schemas.auth import SessionOut, UserPreferencesUpdate, UserResponse
from db.models import RefreshToken, User
from db.session import get_db

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: Annotated[User, Depends(get_current_user)]) -> UserResponse:
    return UserResponse.model_validate(current_user)


@router.patch("/me/preferences", response_model=UserResponse)
async def update_preferences(
    payload: UserPreferencesUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> UserResponse:
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(current_user, field, value)
    await db.commit()
    await db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.get("/me/sessions", response_model=list[SessionOut])
async def list_my_sessions(
    current_user: Annotated[User, Depends(get_current_user)],
    current_session_id: Annotated[str | None, Depends(get_current_session_id)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[SessionOut]:
    now = datetime.now(timezone.utc)
    result = await db.execute(
        select(RefreshToken)
        .where(
            RefreshToken.user_id == current_user.id,
            RefreshToken.revoked_at.is_(None),
            RefreshToken.expires_at > now,
        )
        .order_by(RefreshToken.created_at.desc())
    )
    sessions = result.scalars().all()
    return [
        SessionOut(
            id=s.id,
            family_id=s.family_id,
            user_agent=s.user_agent,
            ip_address=s.ip_address,
            created_at=s.created_at,
            expires_at=s.expires_at,
            is_current=bool(current_session_id and s.id == current_session_id),
        )
        for s in sessions
    ]


@router.delete("/me/sessions/{session_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_my_session(
    session_id: str,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    # Security: filter by both session_id and user_id; return 404 (not 403) to prevent IDOR enumeration.
    session_row = (
        await db.execute(
            select(RefreshToken).where(
                RefreshToken.id == session_id,
                RefreshToken.user_id == current_user.id,
                RefreshToken.revoked_at.is_(None),
            )
        )
    ).scalar_one_or_none()
    if session_row is None:
        raise ApiException(404, "SESSION_NOT_FOUND", "Active session not found.")

    session_row.revoked_at = datetime.now(timezone.utc)
    await db.commit()


@router.delete("/me/sessions", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_all_my_sessions(
    current_user: Annotated[User, Depends(get_current_user)],
    current_session_id: Annotated[str | None, Depends(get_current_session_id)],
    db: Annotated[AsyncSession, Depends(get_db)],
    keep_current: bool = Query(default=False),
) -> None:
    stmt = (
        update(RefreshToken)
        .where(RefreshToken.user_id == current_user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=datetime.now(timezone.utc))
    )
    if keep_current and current_session_id:
        stmt = stmt.where(RefreshToken.id != current_session_id)
    await db.execute(stmt)
    await db.commit()


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_me(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    await db.delete(current_user)
    await db.commit()
