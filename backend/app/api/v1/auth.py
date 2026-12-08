import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, Request, Response, status
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ApiException
from app.common.security import (
    create_access_token,
    generate_refresh_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.config import get_settings
from app.schemas.auth import (
    AuthResponse,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    UserResponse,
)
from db.models import RefreshToken, User
from db.session import get_db

router = APIRouter(prefix="/auth", tags=["auth"])

REFRESH_COOKIE_NAME = "cubedsa_refresh"
MAX_FAILED_LOGINS = 5
LOCKOUT_MINUTES = 15


def _set_refresh_cookie(response: Response, raw_token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=raw_token,
        httponly=True,
        secure=settings.node_env == "production",
        samesite="lax",
        path="/api/v1/auth",
        max_age=settings.refresh_token_ttl_days * 86400,
    )


def _clear_refresh_cookie(response: Response) -> None:
    response.delete_cookie(key=REFRESH_COOKIE_NAME, path="/api/v1/auth")


async def _issue_session(
    db: AsyncSession,
    user: User,
    request: Request,
    response: Response,
    family_id: str | None = None,
) -> tuple[AuthResponse, str]:
    settings = get_settings()
    raw_refresh = generate_refresh_token()
    refresh_record = RefreshToken(
        user_id=user.id,
        family_id=family_id or str(uuid.uuid4()),
        token_hash=hash_token(raw_refresh),
        expires_at=datetime.now(timezone.utc) + timedelta(days=settings.refresh_token_ttl_days),
        user_agent=request.headers.get("user-agent"),
    )
    db.add(refresh_record)
    await db.commit()

    _set_refresh_cookie(response, raw_refresh)
    access_token = create_access_token(user.id, user.role.value)
    return (
        AuthResponse(
            access_token=access_token,
            expires_in=settings.access_token_ttl_minutes * 60,
            user=UserResponse.model_validate(user),
        ),
        refresh_record.id,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    normalized_email = payload.email.lower().strip()
    existing = await db.execute(
        select(User).where(
            (User.email == normalized_email) | (User.username == payload.username)
        )
    )
    if existing.scalar_one_or_none() is not None:
        raise ApiException(
            409,
            "ACCOUNT_EXISTS",
            "An account with this email or username already exists.",
        )

    user = User(
        email=normalized_email,
        username=payload.username,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    await db.flush()

    auth_response, _ = await _issue_session(db, user, request, response)
    return auth_response


@router.post("/login", response_model=AuthResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    normalized_email = payload.email.lower().strip()
    result = await db.execute(select(User).where(User.email == normalized_email))
    user = result.scalar_one_or_none()

    now = datetime.now(timezone.utc)
    if user is not None and user.locked_until is not None:
        locked_until = (
            user.locked_until.replace(tzinfo=timezone.utc)
            if user.locked_until.tzinfo is None
            else user.locked_until
        )
        if locked_until > now:
            raise ApiException(
                429,
                "ACCOUNT_LOCKED",
                "Too many failed login attempts. Please try again later.",
            )

    if user is None or not user.password_hash or not verify_password(payload.password, user.password_hash):
        if user is not None:
            user.failed_logins += 1
            if user.failed_logins >= MAX_FAILED_LOGINS:
                user.locked_until = now + timedelta(minutes=LOCKOUT_MINUTES)
            await db.commit()
        raise ApiException(401, "INVALID_CREDENTIALS", "Invalid email or password.")

    user.failed_logins = 0
    user.locked_until = None
    auth_response, _ = await _issue_session(db, user, request, response)
    return auth_response


@router.post("/refresh", response_model=AuthResponse)
async def refresh_session(
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
    body: RefreshRequest | None = None,
    cookie_token: Annotated[str | None, Cookie(alias=REFRESH_COOKIE_NAME)] = None,
) -> AuthResponse:
    raw_token = cookie_token or (body.refresh_token if body else None)
    if not raw_token:
        raise ApiException(401, "MISSING_REFRESH_TOKEN", "Refresh token is required.")

    token_hash = hash_token(raw_token)
    result = await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
    token_row = result.scalar_one_or_none()

    if token_row is None:
        raise ApiException(401, "INVALID_REFRESH_TOKEN", "Invalid refresh token.")

    now = datetime.now(timezone.utc)
    expires_at = (
        token_row.expires_at.replace(tzinfo=timezone.utc)
        if token_row.expires_at.tzinfo is None
        else token_row.expires_at
    )

    if token_row.revoked_at is not None or token_row.replaced_by is not None:
        # Token reuse detected: revoke the entire token family.
        await db.execute(
            update(RefreshToken)
            .where(RefreshToken.family_id == token_row.family_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        await db.commit()
        _clear_refresh_cookie(response)
        raise ApiException(401, "TOKEN_REUSE_DETECTED", "Session invalidated due to token reuse.")

    if expires_at <= now:
        token_row.revoked_at = now
        await db.commit()
        _clear_refresh_cookie(response)
        raise ApiException(401, "REFRESH_TOKEN_EXPIRED", "Refresh token has expired.")

    user_result = await db.execute(select(User).where(User.id == token_row.user_id))
    user = user_result.scalar_one_or_none()
    if user is None:
        raise ApiException(401, "UNAUTHORIZED", "User account no longer exists.")

    token_row.revoked_at = now
    auth_response, new_id = await _issue_session(
        db, user, request, response, family_id=token_row.family_id
    )
    token_row.replaced_by = new_id
    await db.commit()
    return auth_response


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
    body: RefreshRequest | None = None,
    cookie_token: Annotated[str | None, Cookie(alias=REFRESH_COOKIE_NAME)] = None,
) -> None:
    raw_token = cookie_token or (body.refresh_token if body else None)
    if raw_token:
        token_hash = hash_token(raw_token)
        await db.execute(
            update(RefreshToken)
            .where(RefreshToken.token_hash == token_hash, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=datetime.now(timezone.utc))
        )
        await db.commit()
    _clear_refresh_cookie(response)
