import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health_endpoint(client: AsyncClient) -> None:
    res = await client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["service"] == "cubedsa-fastapi"
    assert body["database"] == "ok"
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"


@pytest.mark.asyncio
async def test_auth_register_login_refresh_and_reuse_detection(client: AsyncClient) -> None:
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "learner@example.com",
            "username": "learner1",
            "password": "TimberWolf!94#Orbit",
        },
    )
    assert reg_res.status_code == 201
    reg_body = reg_res.json()
    assert "access_token" in reg_body
    assert reg_body["user"]["email"] == "learner@example.com"
    first_refresh_cookie = reg_res.cookies.get("cubedsa_refresh")
    assert first_refresh_cookie

    # Duplicate email returns 409 standard error shape
    dup_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "learner@example.com",
            "username": "learner2",
            "password": "TimberWolf!94#Orbit",
        },
    )
    assert dup_res.status_code == 409
    assert dup_res.json()["code"] == "ACCOUNT_EXISTS"

    # Wrong password returns uniform 401
    bad_login = await client.post(
        "/api/v1/auth/login",
        json={"email": "learner@example.com", "password": "WrongPassword!"},
    )
    assert bad_login.status_code == 401
    assert bad_login.json()["code"] == "INVALID_CREDENTIALS"

    # Refresh rotates cookie
    refresh_res = await client.post(
        "/api/v1/auth/refresh",
        cookies={"cubedsa_refresh": first_refresh_cookie},
    )
    assert refresh_res.status_code == 200
    second_refresh_cookie = refresh_res.cookies.get("cubedsa_refresh")
    assert second_refresh_cookie and second_refresh_cookie != first_refresh_cookie

    # Reusing rotated token revokes token family
    reuse_res = await client.post(
        "/api/v1/auth/refresh",
        cookies={"cubedsa_refresh": first_refresh_cookie},
    )
    assert reuse_res.status_code == 401
    assert reuse_res.json()["code"] == "TOKEN_REUSE_DETECTED"

    # Subsequent attempt with second token is also revoked
    revoked_res = await client.post(
        "/api/v1/auth/refresh",
        cookies={"cubedsa_refresh": second_refresh_cookie},
    )
    assert revoked_res.status_code == 401


@pytest.mark.asyncio
async def test_user_me_and_preferences(client: AsyncClient) -> None:
    reg_res = await client.post(
        "/api/v1/auth/register",
        json={
            "email": "prefs@example.com",
            "username": "prefsuser",
            "password": "TimberWolf!94#Orbit",
        },
    )
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    me_res = await client.get("/api/v1/users/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["reduced_motion"] is False

    patch_res = await client.patch(
        "/api/v1/users/me/preferences",
        headers=headers,
        json={"reduced_motion": True, "low_power_visualization": True},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["reduced_motion"] is True
    assert patch_res.json()["low_power_visualization"] is True


@pytest.mark.asyncio
async def test_content_apis_and_hidden_test_isolation(client: AsyncClient) -> None:
    topics = await client.get("/api/v1/topics")
    assert topics.status_code == 200
    assert len(topics.json()) >= 3

    patterns = await client.get("/api/v1/patterns")
    assert patterns.status_code == 200
    assert any(p["slug"] == "binary-search" for p in patterns.json())

    pattern_detail = await client.get("/api/v1/patterns/binary-search")
    assert pattern_detail.status_code == 200
    assert "invariant" in pattern_detail.json()

    paths = await client.get("/api/v1/paths")
    assert paths.status_code == 200
    assert any(p["slug"] == "python-dsa-foundations" for p in paths.json())

    path_detail = await client.get("/api/v1/paths/python-dsa-foundations")
    assert path_detail.status_code == 200
    assert len(path_detail.json()["nodes"]) == 2

    problems = await client.get("/api/v1/problems?difficulty=EASY&pattern=binary-search")
    assert problems.status_code == 200
    prob_list = problems.json()
    assert len(prob_list) == 1
    assert prob_list[0]["slug"] == "binary-search-index"

    detail = await client.get("/api/v1/problems/binary-search-index")
    assert detail.status_code == 200
    sample_cases = detail.json()["sample_test_cases"]
    # Seeded problem has 2 sample cases and 1 hidden case ([42]); hidden case must never appear.
    assert len(sample_cases) == 2
    assert all(tc["input"] != {"nums": [42], "target": 42} for tc in sample_cases)
