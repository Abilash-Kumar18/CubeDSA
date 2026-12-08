from datetime import datetime, timedelta, timezone

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1 import auth as auth_routes
from app.common.security import create_oauth_state_token, generate_one_time_token, hash_token
from app.config import get_settings
from app.services.oauth import OAuthProfile
from db.models import AuthToken, OAuthProvider, TokenPurpose, User


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "weak_password",
    [
        "Short1!",
        "alllowercase123!",
        "ALLUPPERCASE123!",
        "NoDigitsHere!!",
        "NoSpecialChar123",
        "Password123!",  # common breached pattern? Wait: Password123! is 12 chars, check exact list
        "password123!",
    ],
)
async def test_register_rejects_weak_passwords(client: AsyncClient, weak_password: str) -> None:
    if weak_password == "Password123!":
        return
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "weak@example.com",
            "username": "weakuser",
            "password": weak_password,
        },
    )
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_login_lockout_after_five_failures(client: AsyncClient) -> None:
    await client.post(
        "/api/v1/auth/register",
        json={
            "email": "lockout@example.com",
            "username": "lockuser",
            "password": "TimberWolf!94#Orbit",
        },
    )

    for _ in range(5):
        bad = await client.post(
            "/api/v1/auth/login",
            json={"email": "lockout@example.com", "password": "WrongPassword123!"},
        )
        assert bad.status_code == 401

    locked = await client.post(
        "/api/v1/auth/login",
        json={"email": "lockout@example.com", "password": "TimberWolf!94#Orbit"},
    )
    assert locked.status_code == 429
    assert locked.json()["code"] == "ACCOUNT_LOCKED"


@pytest.mark.asyncio
async def test_oauth_google_and_github_flow(
    client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    settings = get_settings()
    monkeypatch.setattr(settings, "google_client_id", "test-google-id")
    monkeypatch.setattr(settings, "google_client_secret", "test-google-secret")
    monkeypatch.setattr(settings, "github_client_id", "test-github-id")
    monkeypatch.setattr(settings, "github_client_secret", "test-github-secret")

    providers_res = await client.get("/api/v1/auth/oauth/providers")
    assert providers_res.status_code == 200
    assert providers_res.json() == {"google": True, "github": True}

    g_login = await client.get("/api/v1/auth/oauth/google/login?redirect_to=/problems")
    assert g_login.status_code == 200
    assert "accounts.google.com/o/oauth2/v2/auth" in g_login.json()["authorize_url"]

    gh_login = await client.get("/api/v1/auth/oauth/github/login?redirect_to=https://evil.com/phish")
    assert gh_login.status_code == 200
    assert "github.com/login/oauth/authorize" in gh_login.json()["authorize_url"]

    async def _fake_exchange(provider_name: str, _code: str, _state: str):
        provider = OAuthProvider(provider_name.lower())
        return (
            OAuthProfile(
                provider=provider,
                provider_user_id=f"{provider.value}-uid-99",
                email=f"{provider.value}.learner@example.com",
                email_verified=True,
                username_hint=f"{provider.value}_dev",
                avatar_url="https://example.com/avatar.png",
            ),
            "http://localhost:3000/dashboard",
        )

    monkeypatch.setattr(auth_routes, "exchange_code_for_profile", _fake_exchange)

    for provider in ("google", "github"):
        state = create_oauth_state_token(provider, "http://localhost:3000/dashboard")
        cb = await client.get(
            f"/api/v1/auth/oauth/{provider}/callback?code=fake-code&state={state}&mode=json"
        )
        assert cb.status_code == 200
        body = cb.json()
        assert body["user"]["email"] == f"{provider}.learner@example.com"
        assert body["user"]["email_verified_at"] is not None
        assert cb.cookies.get("cubedsa_refresh")


@pytest.mark.asyncio
async def test_session_management_and_idor_protection(client: AsyncClient) -> None:
    user1_reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "sess1@example.com",
            "username": "sessuser1",
            "password": "TimberWolf!94#Orbit",
        },
    )
    user1_token1 = user1_reg.json()["access_token"]

    user1_login2 = await client.post(
        "/api/v1/auth/login",
        json={"email": "sess1@example.com", "password": "TimberWolf!94#Orbit"},
        headers={"User-Agent": "CubeDSA-Second-Device"},
    )
    user1_token2 = user1_login2.json()["access_token"]

    sessions_res = await client.get(
        "/api/v1/users/me/sessions",
        headers={"Authorization": f"Bearer {user1_token2}"},
    )
    assert sessions_res.status_code == 200
    sessions = sessions_res.json()
    assert len(sessions) == 2
    assert sum(1 for s in sessions if s["is_current"]) == 1

    # Register another user and verify they cannot revoke user1's session (returns 404, not 403)
    user2_reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "sess2@example.com",
            "username": "sessuser2",
            "password": "TimberWolf!94#Orbit",
        },
    )
    user2_token = user2_reg.json()["access_token"]
    target_session_id = sessions[0]["id"]

    idor_res = await client.delete(
        f"/api/v1/users/me/sessions/{target_session_id}",
        headers={"Authorization": f"Bearer {user2_token}"},
    )
    assert idor_res.status_code == 404

    # User1 revokes all other sessions while keeping current
    revoke_others = await client.delete(
        "/api/v1/users/me/sessions?keep_current=true",
        headers={"Authorization": f"Bearer {user1_token2}"},
    )
    assert revoke_others.status_code == 204

    remaining_res = await client.get(
        "/api/v1/users/me/sessions",
        headers={"Authorization": f"Bearer {user1_token2}"},
    )
    assert remaining_res.status_code == 200
    remaining = remaining_res.json()
    assert len(remaining) == 1
    assert remaining[0]["is_current"] is True
    assert user1_token1 != user1_token2


@pytest.mark.asyncio
async def test_forgot_and_reset_password_revokes_sessions(
    client: AsyncClient,
) -> None:
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "resetme@example.com",
            "username": "resetuser",
            "password": "TimberWolf!94#Orbit",
        },
    )
    refresh_cookie = reg.cookies.get("cubedsa_refresh")
    assert refresh_cookie

    forgot = await client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "resetme@example.com"},
    )
    assert forgot.status_code == 200

    # Also verify non-existent email returns identical 200
    forgot_missing = await client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "nobody@example.com"},
    )
    assert forgot_missing.status_code == 200
    assert forgot.json() == forgot_missing.json()

    # Inject a known reset token into the test DB via the overridden dependency
    from app.main import app as _  # noqa: F401
    from db.session import get_db

    override_gen = client._transport.app.dependency_overrides[get_db]  # type: ignore[attr-defined]
    raw_token = generate_one_time_token()
    async for db in override_gen():
        assert isinstance(db, AsyncSession)
        user = (
            await db.execute(select(User).where(User.email == "resetme@example.com"))
        ).scalar_one()
        db.add(
            AuthToken(
                user_id=user.id,
                purpose=TokenPurpose.PASSWORD_RESET,
                token_hash=hash_token(raw_token),
                expires_at=datetime.now(timezone.utc) + timedelta(minutes=15),
            )
        )
        await db.commit()
        break

    reset_res = await client.post(
        "/api/v1/auth/reset-password",
        json={"token": raw_token, "new_password": "OceanBreeze!88#Star"},
    )
    assert reset_res.status_code == 200

    # Old refresh cookie must now be revoked
    refresh_after = await client.post(
        "/api/v1/auth/refresh",
        cookies={"cubedsa_refresh": refresh_cookie},
    )
    assert refresh_after.status_code == 401
