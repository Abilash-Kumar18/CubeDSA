import jwt
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "bad_password",
    [
        "P@ssw0rd123!",      # leetspeak breached password
        "Adm1n123456!",      # leetspeak admin breached password
        "W3lc0me1234!",      # leetspeak welcome breached password
        "Aaaa123456!",       # 4 repeated chars
        "Secur1tyUser!99",   # contains username ("secur1tyuser" or "alice") -> tested below
    ],
)
async def test_leetspeak_and_repeated_char_passwords_rejected(
    client: AsyncClient, bad_password: str
) -> None:
    if bad_password == "Secur1tyUser!99":
        return
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "leet@example.com",
            "username": "leetuser",
            "password": bad_password,
        },
    )
    assert res.status_code == 422


@pytest.mark.asyncio
async def test_contextual_password_containing_username_or_email_rejected(
    client: AsyncClient,
) -> None:
    res_user = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "alice@example.com",
            "username": "alice_dev",
            "password": "MyAlice_dev99!",
        },
    )
    assert res_user.status_code == 422

    res_email = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "roopadeva@example.com",
            "username": "differentname",
            "password": "Roopadeva!2026",
        },
    )
    assert res_email.status_code == 422


@pytest.mark.asyncio
async def test_mass_assignment_and_control_char_injection_blocked(
    client: AsyncClient,
) -> None:
    # Mass assignment (extra="forbid" rejects role injection)
    mass_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "attacker@example.com",
            "username": "attacker1",
            "password": "TimberWolf!94#Orbit",
            "role": "ADMIN",
        },
    )
    assert mass_res.status_code == 422

    # Null-byte / CRLF injection in password
    null_res = await client.post(
        "/api/v1/auth/login",
        json={
            "email": "attacker@example.com",
            "password": "StrongPassword\x00123!",
        },
    )
    assert null_res.status_code == 422


@pytest.mark.asyncio
async def test_csrf_origin_mismatch_and_jwt_alg_none_rejected(
    client: AsyncClient,
) -> None:
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "csrf@example.com",
            "username": "csrfuser",
            "password": "TimberWolf!94#Orbit",
        },
    )
    assert reg.status_code == 201
    assert "no-store" in reg.headers.get("cache-control", "")
    assert "frame-ancestors 'none'" in reg.headers.get("content-security-policy", "")

    refresh_cookie = reg.cookies.get("cubedsa_refresh")
    assert refresh_cookie

    # Cross-origin cookie refresh must be rejected with 403 CSRF_ORIGIN_MISMATCH
    csrf_res = await client.post(
        "/api/v1/auth/refresh",
        cookies={"cubedsa_refresh": refresh_cookie},
        headers={"Origin": "https://evil.attacker.com"},
    )
    assert csrf_res.status_code == 403
    assert csrf_res.json()["code"] == "CSRF_ORIGIN_MISMATCH"

    # Unsigned JWT ("alg": "none") must be rejected
    forged_none = jwt.encode(
        {"sub": reg.json()["user"]["id"], "type": "access"},
        key="",
        algorithm="none",
    )
    me_res = await client.get(
        "/api/v1/users/me",
        headers={"Authorization": f"Bearer {forged_none}"},
    )
    assert me_res.status_code == 401
    assert me_res.json()["code"] == "INVALID_TOKEN"


@pytest.mark.asyncio
async def test_rate_limiting_and_payload_size_limit(client: AsyncClient) -> None:
    # Forgot password rate limit is 5 req / 60s per IP
    for _ in range(5):
        ok = await client.post(
            "/api/v1/auth/forgot-password",
            json={"email": "nobody@example.com"},
        )
        assert ok.status_code == 200

    limited = await client.post(
        "/api/v1/auth/forgot-password",
        json={"email": "nobody@example.com"},
    )
    assert limited.status_code == 429
    assert limited.json()["code"] == "RATE_LIMIT_EXCEEDED"

    # Oversized Content-Length rejected with 413
    too_big = await client.post(
        "/api/v1/auth/login",
        content=b"{}",
        headers={"Content-Type": "application/json", "Content-Length": "5000000"},
    )
    assert too_big.status_code == 413
    assert too_big.json()["code"] == "PAYLOAD_TOO_LARGE"
