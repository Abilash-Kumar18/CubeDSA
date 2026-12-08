import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated

from urllib.parse import urlparse

from fastapi import APIRouter, Cookie, Depends, Query, Request, Response, status
from fastapi.responses import RedirectResponse
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ApiException
from app.common.rate_limit import auth_rate_limiter
from app.common.security import (
    create_access_token,
    dummy_verify_password,
    generate_one_time_token,
    generate_refresh_token,
    hash_password,
    hash_token,
    validate_password_strength,
    verify_password,
)
from app.config import get_settings
from app.schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    OAuthAuthorizeOut,
    OAuthProvidersOut,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserResponse,
    VerifyEmailRequest,
)
from app.services.oauth import (
    build_authorize_url,
    exchange_code_for_profile,
    get_configured_providers,
    resolve_or_create_oauth_user,
)
from db.models import AuditLog, AuthToken, RefreshToken, TokenPurpose, User
from db.session import get_db

router = APIRouter(prefix="/auth", tags=["auth"])

REFRESH_COOKIE_NAME = "cubedsa_refresh"
MAX_FAILED_LOGINS = 5
LOCKOUT_ESCALATION_MINUTES = (1, 5, 15, 60)


def _client_ip(request: Request) -> str:
    settings = get_settings()
    if settings.trust_proxy_headers:
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()[:64]
    return request.client.host if request.client else "unknown"


def _verify_cookie_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if not origin:
        return
    settings = get_settings()
    allowed = {urlparse(o).netloc for o in settings.cors_origin_list}
    if urlparse(origin).netloc not in allowed:
        raise ApiException(403, "CSRF_ORIGIN_MISMATCH", "Cross-origin cookie request rejected.")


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


async def _record_audit(
    db: AsyncSession,
    action: str,
    actor_id: str | None,
    target: str | None,
    request: Request,
) -> None:
    db.add(
        AuditLog(
            actor_id=actor_id,
            action=action,
            target=target,
            ip=_client_ip(request),
        )
    )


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
        ip_address=_client_ip(request),
    )
    db.add(refresh_record)
    await db.flush()

    _set_refresh_cookie(response, raw_refresh)
    access_token = create_access_token(user.id, user.role.value, session_id=refresh_record.id)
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
    auth_rate_limiter.check(f"register:ip:{_client_ip(request)}", limit=10, window_seconds=60)
    settings = get_settings()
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

    raw_verify_token = generate_one_time_token()
    db.add(
        AuthToken(
            user_id=user.id,
            purpose=TokenPurpose.EMAIL_VERIFY,
            token_hash=hash_token(raw_verify_token),
            expires_at=datetime.now(timezone.utc)
            + timedelta(hours=settings.email_verification_ttl_hours),
        )
    )

    auth_response, _ = await _issue_session(db, user, request, response)
    await _record_audit(db, "AUTH_REGISTER", user.id, normalized_email, request)
    await db.commit()
    return auth_response


@router.post("/verify-email", response_model=MessageResponse)
async def verify_email(
    payload: VerifyEmailRequest,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MessageResponse:
    auth_rate_limiter.check(f"verify:ip:{_client_ip(request)}", limit=20, window_seconds=60)
    token_hash = hash_token(payload.token)
    token_row = (
        await db.execute(
            select(AuthToken).where(
                AuthToken.token_hash == token_hash,
                AuthToken.purpose == TokenPurpose.EMAIL_VERIFY,
            )
        )
    ).scalar_one_or_none()

    now = datetime.now(timezone.utc)
    if token_row is None or token_row.used_at is not None:
        raise ApiException(400, "INVALID_TOKEN", "Verification token is invalid or already used.")

    expires_at = (
        token_row.expires_at.replace(tzinfo=timezone.utc)
        if token_row.expires_at.tzinfo is None
        else token_row.expires_at
    )
    if expires_at <= now:
        raise ApiException(400, "TOKEN_EXPIRED", "Verification token has expired.")

    user = (await db.execute(select(User).where(User.id == token_row.user_id))).scalar_one_or_none()
    if user is None:
        raise ApiException(404, "USER_NOT_FOUND", "User not found.")

    try:
        validate_password_strength(
            payload.new_password,
            email=user.email,
            username=user.username,
        )
    except ValueError as exc:
        raise ApiException(422, "WEAK_PASSWORD", str(exc))

    token_row.used_at = now
    user.email_verified_at = now
    await _record_audit(db, "AUTH_EMAIL_VERIFIED", user.id, user.email, request)
    await db.commit()
    return MessageResponse(message="Email address verified successfully.")


@router.post("/login", response_model=AuthResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> AuthResponse:
    client_ip = _client_ip(request)
    normalized_email = payload.email.lower().strip()
    auth_rate_limiter.check(f"login:ip:{client_ip}", limit=20, window_seconds=60)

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
            await _record_audit(db, "AUTH_LOGIN_LOCKED", user.id, normalized_email, request)
            await db.commit()
            raise ApiException(
                429,
                "ACCOUNT_LOCKED",
                "Too many failed login attempts. Please try again later.",
            )

    if user is None or not user.password_hash:
        dummy_verify_password(payload.password)
        raise ApiException(401, "INVALID_CREDENTIALS", "Invalid email or password.")

    if not verify_password(payload.password, user.password_hash):
        user.failed_logins += 1
        if user.failed_logins >= MAX_FAILED_LOGINS:
            tier = min(user.failed_logins - MAX_FAILED_LOGINS, len(LOCKOUT_ESCALATION_MINUTES) - 1)
            user.locked_until = now + timedelta(minutes=LOCKOUT_ESCALATION_MINUTES[tier])
        await _record_audit(db, "AUTH_LOGIN_FAILED", user.id, normalized_email, request)
        await db.commit()
        raise ApiException(401, "INVALID_CREDENTIALS", "Invalid email or password.")

    user.failed_logins = 0
    user.locked_until = None
    auth_response, session_id = await _issue_session(db, user, request, response)
    await _record_audit(db, "AUTH_LOGIN_SUCCESS", user.id, session_id, request)
    await db.commit()
    return auth_response


@router.post("/refresh", response_model=AuthResponse)
async def refresh_session(
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
    body: RefreshRequest | None = None,
    cookie_token: Annotated[str | None, Cookie(alias=REFRESH_COOKIE_NAME)] = None,
) -> AuthResponse:
    auth_rate_limiter.check(f"refresh:ip:{_client_ip(request)}", limit=30, window_seconds=60)
    if cookie_token:
        _verify_cookie_origin(request)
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
        await db.execute(
            update(RefreshToken)
            .where(RefreshToken.family_id == token_row.family_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )
        await _record_audit(
            db, "AUTH_TOKEN_REUSE_DETECTED", token_row.user_id, token_row.family_id, request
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
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
    body: RefreshRequest | None = None,
    cookie_token: Annotated[str | None, Cookie(alias=REFRESH_COOKIE_NAME)] = None,
) -> None:
    if cookie_token:
        _verify_cookie_origin(request)
    raw_token = cookie_token or (body.refresh_token if body else None)
    if raw_token:
        token_hash = hash_token(raw_token)
        token_row = (
            await db.execute(select(RefreshToken).where(RefreshToken.token_hash == token_hash))
        ).scalar_one_or_none()
        if token_row is not None and token_row.revoked_at is None:
            token_row.revoked_at = datetime.now(timezone.utc)
            await _record_audit(db, "AUTH_LOGOUT", token_row.user_id, token_row.id, request)
            await db.commit()
    _clear_refresh_cookie(response)


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MessageResponse:
    auth_rate_limiter.check(f"forgot:ip:{_client_ip(request)}", limit=5, window_seconds=60)
    settings = get_settings()
    normalized_email = payload.email.lower().strip()
    user = (
        await db.execute(select(User).where(User.email == normalized_email))
    ).scalar_one_or_none()

    if user is not None:
        raw_reset_token = generate_one_time_token()
        db.add(
            AuthToken(
                user_id=user.id,
                purpose=TokenPurpose.PASSWORD_RESET,
                token_hash=hash_token(raw_reset_token),
                expires_at=datetime.now(timezone.utc)
                + timedelta(minutes=settings.password_reset_ttl_minutes),
            )
        )
        await _record_audit(db, "AUTH_PASSWORD_RESET_REQUESTED", user.id, user.email, request)
        await db.commit()

    # Always return uniform response to prevent email enumeration.
    return MessageResponse(
        message="If an account with that email exists, password reset instructions have been sent."
    )


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(
    payload: ResetPasswordRequest,
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> MessageResponse:
    token_hash = hash_token(payload.token)
    token_row = (
        await db.execute(
            select(AuthToken).where(
                AuthToken.token_hash == token_hash,
                AuthToken.purpose == TokenPurpose.PASSWORD_RESET,
            )
        )
    ).scalar_one_or_none()

    now = datetime.now(timezone.utc)
    if token_row is None or token_row.used_at is not None:
        raise ApiException(400, "INVALID_TOKEN", "Password reset token is invalid or already used.")

    expires_at = (
        token_row.expires_at.replace(tzinfo=timezone.utc)
        if token_row.expires_at.tzinfo is None
        else token_row.expires_at
    )
    if expires_at <= now:
        raise ApiException(400, "TOKEN_EXPIRED", "Password reset token has expired.")

    user = (await db.execute(select(User).where(User.id == token_row.user_id))).scalar_one_or_none()
    if user is None:
        raise ApiException(404, "USER_NOT_FOUND", "User not found.")

    try:
        validate_password_strength(
            payload.new_password,
            email=user.email,
            username=user.username,
        )
    except ValueError as exc:
        raise ApiException(422, "WEAK_PASSWORD", str(exc))

    token_row.used_at = now
    user.password_hash = hash_password(payload.new_password)
    user.failed_logins = 0
    user.locked_until = None

    # Revoke all active sessions on password reset.
    await db.execute(
        update(RefreshToken)
        .where(RefreshToken.user_id == user.id, RefreshToken.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    await _record_audit(db, "AUTH_PASSWORD_RESET_COMPLETED", user.id, user.email, request)
    await db.commit()
    _clear_refresh_cookie(response)
    return MessageResponse(message="Password has been reset and all existing sessions were revoked.")


@router.get("/oauth/providers", response_model=OAuthProvidersOut)
async def list_oauth_providers() -> OAuthProvidersOut:
    return OAuthProvidersOut(**get_configured_providers())


@router.get("/oauth/{provider}/login", response_model=OAuthAuthorizeOut)
async def oauth_login(
    provider: str,
    redirect_to: str | None = Query(default=None),
    redirect: bool = Query(default=False),
):
    authorize_url = build_authorize_url(provider, redirect_to=redirect_to)
    if redirect:
        return RedirectResponse(url=authorize_url, status_code=status.HTTP_302_FOUND)
    return OAuthAuthorizeOut(provider=provider.lower(), authorize_url=authorize_url)


@router.get("/oauth/{provider}/callback")
async def oauth_callback(
    provider: str,
    code: str,
    state: str,
    request: Request,
    response: Response,
    db: Annotated[AsyncSession, Depends(get_db)],
    mode: str = Query(default="redirect"),
):
    profile, redirect_to = await exchange_code_for_profile(provider, code, state)
    user = await resolve_or_create_oauth_user(db, profile)
    auth_response, session_id = await _issue_session(db, user, request, response)
    await _record_audit(
        db,
        f"AUTH_OAUTH_{profile.provider.value.upper()}",
        user.id,
        session_id,
        request,
    )
    await db.commit()

    if mode == "json":
        return auth_response

    redirect_response = RedirectResponse(url=redirect_to, status_code=status.HTTP_302_FOUND)
    for header_name, header_val in response.raw_headers:
        if header_name.lower() == b"set-cookie":
            redirect_response.raw_headers.append((header_name, header_val))
    return redirect_response
