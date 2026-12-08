import hashlib
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

from app.config import get_settings

_hasher = PasswordHasher(time_cost=2, memory_cost=65536, parallelism=2)

# Expanded breached / commonly leaked password & base-word list
COMMON_BREACHED_PASSWORDS = frozenset(
    {
        "password",
        "password1",
        "password12",
        "password123",
        "password1234",
        "password123!",
        "passw0rd",
        "p@ssword",
        "p@ssw0rd",
        "p@ssw0rd123",
        "qwerty",
        "qwerty123",
        "qwerty1234",
        "qwerty12345",
        "qwertyuiop",
        "1234567890",
        "0987654321",
        "1qaz2wsx",
        "1q2w3e4r",
        "1q2w3e4r5t",
        "zaq12wsx",
        "letmein",
        "letmein123",
        "letmein1234",
        "admin",
        "admin123",
        "admin1234",
        "admin123456",
        "administrator",
        "welcome",
        "welcome123",
        "welcome1234",
        "cubedsa",
        "cubedsa123",
        "cubedsa1234",
        "changeme",
        "changeme123",
        "iloveyou",
        "iloveyou123",
        "sunshine",
        "princess",
        "football",
        "baseball",
        "dragon",
        "monkey",
        "shadow",
        "master",
        "trustno1",
        "superman",
        "batman",
        "starwars",
        "pokemon",
        "naruto",
        "ninja",
        "qwertyuiop1",
        "asdfghjkl",
        "zxcvbnm",
        "abc123456",
        "abcd1234",
        "default123",
        "root123456",
        "test123456",
        "guest12345",
        "spring2025",
        "summer2025",
        "winter2025",
        "autumn2025",
        "spring2026",
        "summer2026",
        "winter2026",
        "autumn2026",
        "india12345",
        "london1234",
    }
)

_LEET_MAP = str.maketrans(
    {
        "@": "a",
        "4": "a",
        "0": "o",
        "1": "i",
        "!": "i",
        "3": "e",
        "$": "s",
        "5": "s",
        "7": "t",
    }
)

# Precomputed dummy Argon2id hash for constant-time login checks when user is not found.
_DUMMY_PASSWORD_HASH = _hasher.hash("dummy-constant-time-verification-value")

_CONTROL_CHARS_RE = re.compile(r"[\x00-\x1f\x7f]")


def reject_control_chars(value: str, field_name: str = "input") -> str:
    if _CONTROL_CHARS_RE.search(value):
        raise ValueError(f"{field_name} contains invalid control characters.")
    return value


def _normalize_leet(value: str) -> str:
    lowered = value.lower().strip()
    translated = lowered.translate(_LEET_MAP)
    return re.sub(r"[^a-z0-9]", "", translated)


def validate_password_strength(
    password: str,
    *,
    email: str | None = None,
    username: str | None = None,
) -> str:
    reject_control_chars(password, "password")

    if len(password) < 10:
        raise ValueError("Password must be at least 10 characters long.")
    if len(password) > 128:
        raise ValueError("Password must be at most 128 characters long.")

    lowered = password.lower().strip()
    normalized_leet = _normalize_leet(password)
    stripped_alpha = re.sub(r"[^a-z]", "", lowered)
    stripped_leet_alpha = re.sub(r"[^a-z]", "", normalized_leet)

    if (
        lowered in COMMON_BREACHED_PASSWORDS
        or normalized_leet in COMMON_BREACHED_PASSWORDS
        or stripped_alpha in COMMON_BREACHED_PASSWORDS
        or stripped_leet_alpha in COMMON_BREACHED_PASSWORDS
        or any(
            len(word) >= 5 and (word in lowered or word in normalized_leet)
            for word in COMMON_BREACHED_PASSWORDS
        )
    ):
        raise ValueError("This password has appeared in known breaches or is too common.")

    if re.search(r"(.)\1{3,}", lowered):
        raise ValueError("Password must not contain 4 or more repeated characters in a row.")

    if not re.search(r"[A-Z]", password):
        raise ValueError("Password must include at least one uppercase letter.")
    if not re.search(r"[a-z]", password):
        raise ValueError("Password must include at least one lowercase letter.")
    if not re.search(r"\d", password):
        raise ValueError("Password must include at least one digit.")
    if not re.search(r"[^A-Za-z0-9]", password):
        raise ValueError("Password must include at least one special character.")

    if username and len(username) >= 3 and username.lower() in lowered:
        raise ValueError("Password must not contain your username.")
    if email:
        local_part = email.split("@", 1)[0].lower()
        if len(local_part) >= 3 and local_part in lowered:
            raise ValueError("Password must not contain your email address.")

    return password


def hash_password(plain_password: str) -> str:
    settings = get_settings()
    return _hasher.hash(f"{plain_password}{settings.password_pepper}")


def verify_password(plain_password: str, password_hash: str) -> bool:
    settings = get_settings()
    try:
        return _hasher.verify(password_hash, f"{plain_password}{settings.password_pepper}")
    except VerifyMismatchError:
        return False


def dummy_verify_password(plain_password: str) -> None:
    try:
        _hasher.verify(_DUMMY_PASSWORD_HASH, plain_password)
    except VerifyMismatchError:
        pass


def create_access_token(user_id: str, role: str, session_id: str | None = None) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "sub": user_id,
        "role": role,
        "type": "access",
        "iss": "cubedsa-api",
        "aud": "cubedsa-client",
        "jti": secrets.token_urlsafe(16),
        "nbf": int(now.timestamp()),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=settings.access_token_ttl_minutes)).timestamp()),
    }
    if session_id:
        payload["sid"] = session_id
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    return jwt.decode(
        token,
        settings.jwt_secret,
        algorithms=[settings.jwt_algorithm],
        issuer="cubedsa-api",
        audience="cubedsa-client",
        options={"require": ["sub", "exp", "iat", "nbf", "jti"]},
    )


def create_oauth_state_token(provider: str, redirect_to: str) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "type": "oauth_state",
        "provider": provider,
        "redirect_to": redirect_to,
        "nonce": secrets.token_urlsafe(16),
        "iss": "cubedsa-api",
        "aud": "cubedsa-oauth",
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=10)).timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def verify_oauth_state_token(state_token: str, expected_provider: str) -> dict[str, Any]:
    settings = get_settings()
    payload = jwt.decode(
        state_token,
        settings.jwt_secret,
        algorithms=[settings.jwt_algorithm],
        issuer="cubedsa-api",
        audience="cubedsa-oauth",
        options={"require": ["exp", "iat", "nonce"]},
    )
    if payload.get("type") != "oauth_state" or payload.get("provider") != expected_provider:
        raise jwt.InvalidTokenError("OAuth state mismatch")
    return payload


def generate_refresh_token() -> str:
    return secrets.token_urlsafe(48)


def generate_one_time_token() -> str:
    return secrets.token_urlsafe(32)


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
