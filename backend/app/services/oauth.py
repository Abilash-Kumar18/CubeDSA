import re
import secrets
from dataclasses import dataclass
from datetime import datetime, timezone
from urllib.parse import urlencode, urlparse

import httpx
import jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.common.errors import ApiException
from app.common.security import create_oauth_state_token, verify_oauth_state_token
from app.config import get_settings
from db.models import OAuthAccount, OAuthProvider, User


@dataclass(frozen=True)
class OAuthProfile:
    provider: OAuthProvider
    provider_user_id: str
    email: str
    email_verified: bool
    username_hint: str
    avatar_url: str | None = None


def get_configured_providers() -> dict[str, bool]:
    settings = get_settings()
    return {
        "google": bool(settings.google_client_id and settings.google_client_secret),
        "github": bool(settings.github_client_id and settings.github_client_secret),
    }


def sanitize_redirect_target(redirect_to: str | None) -> str:
    settings = get_settings()
    if not redirect_to:
        return f"{settings.app_url.rstrip('/')}/dashboard"
    if redirect_to.startswith("/") and not redirect_to.startswith("//"):
        return f"{settings.app_url.rstrip('/')}{redirect_to}"
    parsed = urlparse(redirect_to)
    app_parsed = urlparse(settings.app_url)
    if parsed.scheme in {"http", "https"} and parsed.netloc == app_parsed.netloc:
        return redirect_to
    return f"{settings.app_url.rstrip('/')}/dashboard"


def build_authorize_url(provider_name: str, redirect_to: str | None = None) -> str:
    settings = get_settings()
    try:
        provider = OAuthProvider(provider_name.lower())
    except ValueError:
        raise ApiException(400, "UNSUPPORTED_PROVIDER", f"Unsupported OAuth provider: {provider_name}")

    safe_redirect = sanitize_redirect_target(redirect_to)
    state = create_oauth_state_token(provider.value, safe_redirect)

    if provider == OAuthProvider.GOOGLE:
        if not (settings.google_client_id and settings.google_client_secret):
            raise ApiException(503, "OAUTH_NOT_CONFIGURED", "Google Sign-In is not configured.")
        params = urlencode(
            {
                "client_id": settings.google_client_id,
                "redirect_uri": settings.google_redirect_uri,
                "response_type": "code",
                "scope": "openid email profile",
                "state": state,
                "access_type": "offline",
                "prompt": "select_account",
            }
        )
        return f"https://accounts.google.com/o/oauth2/v2/auth?{params}"

    if not (settings.github_client_id and settings.github_client_secret):
        raise ApiException(503, "OAUTH_NOT_CONFIGURED", "GitHub Sign-In is not configured.")
    params = urlencode(
        {
            "client_id": settings.github_client_id,
            "redirect_uri": settings.github_redirect_uri,
            "scope": "read:user user:email",
            "state": state,
        }
    )
    return f"https://github.com/login/oauth/authorize?{params}"


async def exchange_code_for_profile(
    provider_name: str,
    code: str,
    state: str,
) -> tuple[OAuthProfile, str]:
    settings = get_settings()
    try:
        provider = OAuthProvider(provider_name.lower())
    except ValueError:
        raise ApiException(400, "UNSUPPORTED_PROVIDER", f"Unsupported OAuth provider: {provider_name}")

    try:
        state_payload = verify_oauth_state_token(state, provider.value)
    except jwt.PyJWTError:
        raise ApiException(400, "INVALID_OAUTH_STATE", "Invalid or expired OAuth state.")

    redirect_to = sanitize_redirect_target(state_payload.get("redirect_to"))

    async with httpx.AsyncClient(timeout=10.0) as client:
        if provider == OAuthProvider.GOOGLE:
            if not (settings.google_client_id and settings.google_client_secret):
                raise ApiException(503, "OAUTH_NOT_CONFIGURED", "Google Sign-In is not configured.")
            token_res = await client.post(
                "https://oauth2.googleapis.com/token",
                data={
                    "client_id": settings.google_client_id,
                    "client_secret": settings.google_client_secret,
                    "code": code,
                    "grant_type": "authorization_code",
                    "redirect_uri": settings.google_redirect_uri,
                },
            )
            if token_res.status_code != 200:
                raise ApiException(401, "OAUTH_EXCHANGE_FAILED", "Google token exchange failed.")
            access_token = token_res.json().get("access_token")
            if not access_token:
                raise ApiException(401, "OAUTH_EXCHANGE_FAILED", "Missing Google access token.")

            user_res = await client.get(
                "https://openidconnect.googleapis.com/v1/userinfo",
                headers={"Authorization": f"Bearer {access_token}"},
            )
            if user_res.status_code != 200:
                raise ApiException(401, "OAUTH_USERINFO_FAILED", "Failed to fetch Google profile.")
            info = user_res.json()
            email = (info.get("email") or "").lower().strip()
            if not email:
                raise ApiException(400, "OAUTH_EMAIL_MISSING", "Google account has no email.")
            return (
                OAuthProfile(
                    provider=OAuthProvider.GOOGLE,
                    provider_user_id=str(info["sub"]),
                    email=email,
                    email_verified=bool(info.get("email_verified", False)),
                    username_hint=info.get("name") or email.split("@")[0],
                    avatar_url=info.get("picture"),
                ),
                redirect_to,
            )

        # GitHub OAuth
        if not (settings.github_client_id and settings.github_client_secret):
            raise ApiException(503, "OAUTH_NOT_CONFIGURED", "GitHub Sign-In is not configured.")
        token_res = await client.post(
            "https://github.com/login/oauth/access_token",
            headers={"Accept": "application/json"},
            data={
                "client_id": settings.github_client_id,
                "client_secret": settings.github_client_secret,
                "code": code,
                "redirect_uri": settings.github_redirect_uri,
            },
        )
        if token_res.status_code != 200:
            raise ApiException(401, "OAUTH_EXCHANGE_FAILED", "GitHub token exchange failed.")
        access_token = token_res.json().get("access_token")
        if not access_token:
            raise ApiException(401, "OAUTH_EXCHANGE_FAILED", "Missing GitHub access token.")

        gh_headers = {
            "Authorization": f"Bearer {access_token}",
            "Accept": "application/vnd.github+json",
        }
        user_res = await client.get("https://api.github.com/user", headers=gh_headers)
        if user_res.status_code != 200:
            raise ApiException(401, "OAUTH_USERINFO_FAILED", "Failed to fetch GitHub profile.")
        info = user_res.json()

        email = (info.get("email") or "").lower().strip()
        email_verified = False
        emails_res = await client.get("https://api.github.com/user/emails", headers=gh_headers)
        if emails_res.status_code == 200:
            emails = emails_res.json()
            primary_verified = next(
                (e for e in emails if e.get("primary") and e.get("verified")),
                None,
            )
            any_verified = primary_verified or next((e for e in emails if e.get("verified")), None)
            if any_verified:
                email = any_verified["email"].lower().strip()
                email_verified = True

        if not email:
            raise ApiException(400, "OAUTH_EMAIL_MISSING", "GitHub account has no accessible email.")

        return (
            OAuthProfile(
                provider=OAuthProvider.GITHUB,
                provider_user_id=str(info["id"]),
                email=email,
                email_verified=email_verified,
                username_hint=info.get("login") or email.split("@")[0],
                avatar_url=info.get("avatar_url"),
            ),
            redirect_to,
        )


async def _generate_unique_username(db: AsyncSession, hint: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "", hint)[:24] or "learner"
    if len(cleaned) < 3:
        cleaned = f"{cleaned}_user"
    candidate = cleaned
    for _ in range(5):
        exists = (
            await db.execute(select(User.id).where(User.username == candidate))
        ).scalar_one_or_none()
        if exists is None:
            return candidate
        candidate = f"{cleaned[:22]}_{secrets.token_hex(2)}"
    return f"user_{secrets.token_hex(4)}"


async def resolve_or_create_oauth_user(db: AsyncSession, profile: OAuthProfile) -> User:
    linked = (
        await db.execute(
            select(OAuthAccount).where(
                OAuthAccount.provider == profile.provider,
                OAuthAccount.provider_user_id == profile.provider_user_id,
            )
        )
    ).scalar_one_or_none()

    if linked is not None:
        user = (await db.execute(select(User).where(User.id == linked.user_id))).scalar_one()
        if profile.avatar_url and not user.avatar_url:
            user.avatar_url = profile.avatar_url
        if profile.email_verified and user.email_verified_at is None:
            user.email_verified_at = datetime.now(timezone.utc)
        await db.flush()
        return user

    user = (await db.execute(select(User).where(User.email == profile.email))).scalar_one_or_none()
    if user is None:
        username = await _generate_unique_username(db, profile.username_hint)
        user = User(
            email=profile.email,
            username=username,
            password_hash=None,
            avatar_url=profile.avatar_url,
            email_verified_at=datetime.now(timezone.utc) if profile.email_verified else None,
        )
        db.add(user)
        await db.flush()
    elif profile.email_verified and user.email_verified_at is None:
        user.email_verified_at = datetime.now(timezone.utc)

    db.add(
        OAuthAccount(
            user_id=user.id,
            provider=profile.provider,
            provider_user_id=profile.provider_user_id,
            provider_email=profile.email,
        )
    )
    await db.flush()
    return user
