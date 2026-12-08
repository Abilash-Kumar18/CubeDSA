from typing import Annotated

import jwt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ApiException
from app.common.security import decode_access_token
from db.models import User, UserRole
from db.session import get_db

_bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_auth_claims(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)],
) -> dict:
    if credentials is None or not credentials.credentials:
        raise ApiException(401, "UNAUTHORIZED", "Authentication credentials were not provided.")

    try:
        payload = decode_access_token(credentials.credentials)
    except jwt.PyJWTError:
        raise ApiException(401, "INVALID_TOKEN", "Invalid or expired access token.")

    if not payload.get("sub") or payload.get("type") != "access":
        raise ApiException(401, "INVALID_TOKEN", "Invalid access token payload.")
    return payload


async def get_current_user(
    claims: Annotated[dict, Depends(get_current_auth_claims)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User:
    result = await db.execute(select(User).where(User.id == claims["sub"]))
    user = result.scalar_one_or_none()
    if user is None:
        raise ApiException(401, "UNAUTHORIZED", "User account no longer exists.")
    return user


async def get_current_session_id(
    claims: Annotated[dict, Depends(get_current_auth_claims)],
) -> str | None:
    return claims.get("sid")


async def get_optional_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer_scheme)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> User | None:
    if credentials is None or not credentials.credentials:
        return None
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = payload.get("sub")
        if not user_id or payload.get("type") != "access":
            return None
        result = await db.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()
    except jwt.PyJWTError:
        return None


def require_roles(*roles: UserRole):
    async def _role_guard(user: Annotated[User, Depends(get_current_user)]) -> User:
        if user.role not in roles:
            raise ApiException(403, "FORBIDDEN", "You do not have permission for this action.")
        return user

    return _role_guard
