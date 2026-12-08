import pytest
from httpx import ASGITransport, AsyncClient

from app.config import get_settings
from app.main import create_app


@pytest.mark.asyncio
async def test_validation_error_never_echoes_password(client: AsyncClient) -> None:
    leaked_candidate = "Short1!"
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "noleak@example.com",
            "username": "noleakuser",
            "password": leaked_candidate,
        },
    )
    assert res.status_code == 422
    raw_body = res.text
    assert leaked_candidate not in raw_body
    body = res.json()
    assert body["code"] == "VALIDATION_ERROR"
    assert body["statusCode"] == 422
    assert "fields" in body["details"]


@pytest.mark.asyncio
async def test_user_and_auth_responses_exclude_internal_fields(client: AsyncClient) -> None:
    res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "safeuser@example.com",
            "username": "safeuser1",
            "password": "TimberWolf!94#Orbit",
        },
    )
    assert res.status_code == 201
    user_obj = res.json()["user"]
    for forbidden in ("password_hash", "failed_logins", "locked_until", "mfa_secret_enc", "token_hash"):
        assert forbidden not in user_obj


def test_settings_repr_hides_secrets(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = get_settings()
    monkeypatch.setattr(settings, "jwt_secret", "SUPER_SECRET_JWT_VALUE")
    monkeypatch.setattr(settings, "password_pepper", "SUPER_SECRET_PEPPER")
    monkeypatch.setattr(settings, "gemini_api_key", "AIzaSySuperSecretKey")
    monkeypatch.setattr(settings, "google_client_secret", "GOCSPX-Secret")
    monkeypatch.setattr(settings, "github_client_secret", "ghs_Secret")

    rendered = repr(settings)
    assert "SUPER_SECRET_JWT_VALUE" not in rendered
    assert "SUPER_SECRET_PEPPER" not in rendered
    assert "AIzaSySuperSecretKey" not in rendered
    assert "GOCSPX-Secret" not in rendered
    assert "ghs_Secret" not in rendered


@pytest.mark.asyncio
async def test_production_disables_openapi_and_docs(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = get_settings()
    monkeypatch.setattr(settings, "node_env", "production")
    prod_app = create_app()

    async with AsyncClient(
        transport=ASGITransport(app=prod_app), base_url="http://testserver"
    ) as prod_client:
        for path in ("/docs", "/redoc", "/openapi.json"):
            res = await prod_client.get(path)
            assert res.status_code == 404
