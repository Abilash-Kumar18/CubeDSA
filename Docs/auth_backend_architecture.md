# CubeDSA — Authentication & Session Backend Architecture

This document visualizes the implemented FastAPI authentication, OAuth 2.0, validation, session management, and security-hardening architecture in `backend/`.

---

## 1. High-Level Architecture

```mermaid
flowchart TD
    C["Client / Browser"] -->|"HTTPS / JSON + HttpOnly Cookie"| MW1["CORSMiddleware (strict allowlist)"]
    MW1 --> MW2["body_size_limit_middleware (1 MB cap -> 413)"]
    MW2 --> MW3["security_headers_middleware (CSP, no-store on /auth, X-Frame-Options: DENY)"]

    MW3 --> R1["/api/v1/auth/* (auth.py)"]
    MW3 --> R2["/api/v1/users/* (users.py)"]

    R1 --> RL["SlidingWindowRateLimiter (rate_limit.py)"]
    R1 --> CSRF["_verify_cookie_origin (Origin check)"]
    R1 --> VAL["StrictSchema (extra='forbid') + Password & Control-Char Checks"]
    R1 --> SEC["security.py (Argon2id + Pepper, HS256 JWT, SHA-256 Tokens)"]
    R1 --> OA["oauth.py (Google & GitHub OAuth 2.0)"]

    R2 --> DEP["dependencies.py (Bearer JWT + sid extraction)"]
    DEP --> SEC

    R1 --> DB[("SQLAlchemy 2 Async DB")]
    R2 --> DB
    OA --> DB
    OA -->|"HTTPS"| EXT["Google / GitHub OAuth APIs"]
```

---

## 2. Registration & Password Validation Flow

```mermaid
flowchart TD
    A["POST /api/v1/auth/register"] --> B["Rate Limit: 10 req / 60s per IP"]
    B --> C["StrictSchema (extra='forbid')"]
    C --> D{"Control chars or weak/breached password?"}
    D -->|"Len < 10, missing class, 4+ repeats, leetspeak breached word, or contains email/username"| E["422 VALIDATION_ERROR (raw input & ctx stripped)"]
    D -->|"Valid"| F{"Email or username exists?"}
    F -->|"Yes"| G["409 ACCOUNT_EXISTS"]
    F -->|"No"| H["Hash password with Argon2id + server pepper"]
    H --> I["Create User + single-use EMAIL_VERIFY AuthToken (SHA-256)"]
    I --> J["Issue RefreshToken + HttpOnly cookie + Access JWT (with sid, jti, iss, aud)"]
    J --> K["Write AuditLog (AUTH_REGISTER) -> 201 Created"]
```

---

## 3. Login, Constant-Time Verification & Escalating Lockout

```mermaid
sequenceDiagram
    participant U as Client
    participant A as /api/v1/auth/login
    participant RL as Rate Limiter
    participant S as security.py (Argon2id)
    participant DB as Database

    U->>A: POST { email, password }
    A->>RL: Check login:ip:{ip} (20 req / 60s)
    A->>DB: SELECT User WHERE email = normalized_email
    alt User locked_until > now
        A->>DB: AuditLog (AUTH_LOGIN_LOCKED)
        A-->>U: 429 ACCOUNT_LOCKED
    else User not found or no password_hash
        A->>S: dummy_verify_password(password) (constant-time)
        A-->>U: 401 INVALID_CREDENTIALS
    else Password mismatch
        A->>DB: Increment failed_logins; set locked_until (1 -> 5 -> 15 -> 60m)
        A->>DB: AuditLog (AUTH_LOGIN_FAILED)
        A-->>U: 401 INVALID_CREDENTIALS
    else Password valid
        A->>DB: Reset failed_logins = 0, locked_until = NULL
        A->>DB: Create RefreshToken + AuditLog (AUTH_LOGIN_SUCCESS)
        A-->>U: 200 AuthResponse + Set-Cookie (cubedsa_refresh, HttpOnly)
    end
```

---

## 4. Refresh Token Rotation, Reuse Detection & CSRF Protection

```mermaid
sequenceDiagram
    participant U as Client
    participant A as /api/v1/auth/refresh
    participant DB as Database

    U->>A: POST (cubedsa_refresh cookie or body)
    A->>A: Rate limit (30 req / 60s)
    opt Cookie present
        A->>A: _verify_cookie_origin(Origin in CORS_ORIGINS)
    end
    A->>DB: Lookup RefreshToken by SHA-256(raw_token)
    alt Token already revoked or replaced_by != NULL
        A->>DB: Revoke ALL tokens in family_id
        A->>DB: AuditLog (AUTH_TOKEN_REUSE_DETECTED)
        A-->>U: 401 TOKEN_REUSE_DETECTED + Clear cookie
    else Token expired
        A->>DB: Mark revoked_at = now
        A-->>U: 401 REFRESH_TOKEN_EXPIRED + Clear cookie
    else Valid active token
        A->>DB: Revoke old token, issue new RefreshToken (same family_id), set replaced_by
        A-->>U: 200 New Access JWT + Rotated HttpOnly cookie
    end
```

---

## 5. Google & GitHub OAuth 2.0 Flow

```mermaid
sequenceDiagram
    participant U as Browser / Client
    participant API as /api/v1/auth/oauth/{provider}
    participant P as Google / GitHub
    participant DB as Database

    U->>API: GET /login?redirect_to=/dashboard
    API->>API: sanitize_redirect_target + sign state JWT (10m TTL, nonce, aud='cubedsa-oauth')
    API-->>U: authorize_url (or 302 Redirect)
    U->>P: User consents on Google / GitHub
    P-->>U: Redirect to /callback?code=...&state=...
    U->>API: GET /callback?code=...&state=...
    API->>API: verify_oauth_state_token(state, provider)
    API->>P: Exchange code for provider access_token
    API->>P: Fetch userinfo (+ /user/emails for GitHub)
    API->>DB: Lookup or create User + OAuthAccount; mark email_verified_at if verified
    API->>DB: Issue RefreshToken + AuditLog (AUTH_OAUTH_GOOGLE / GITHUB)
    API-->>U: 302 Redirect to app (with Set-Cookie) or 200 JSON (mode=json)
```

---

## 6. Password Reset & IDOR-Safe Session Management

```mermaid
flowchart LR
    FP["POST /auth/forgot-password (5 req/60s)"] -->|"Always 200 (no enumeration)"| TK["Create PASSWORD_RESET AuthToken (SHA-256, 30m TTL)"]
    TK --> RP["POST /auth/reset-password"]
    RP -->|"Validate token + password strength"| RV["Update password_hash + Revoke ALL active RefreshTokens"]

    ME["GET /users/me/sessions"] -->|"Filter user_id == current_user.id"| LS["List active sessions (flag is_current via JWT sid)"]
    DEL1["DELETE /users/me/sessions/:id"] -->|"Filter id AND user_id"| NF{"Owned?"}
    NF -->|"No"| E404["404 SESSION_NOT_FOUND (no 403 IDOR leak)"]
    NF -->|"Yes"| REV1["Revoke target session"]
    DELA["DELETE /users/me/sessions?keep_current=true"] --> REVA["Revoke all other sessions"]
```

---

## 7. Authentication Data Model

```mermaid
erDiagram
    USERS ||--o{ REFRESH_TOKENS : "owns sessions"
    USERS ||--o{ OAUTH_ACCOUNTS : "links providers"
    USERS ||--o{ AUTH_TOKENS : "verification & reset"
    USERS ||--o{ AUDIT_LOG : "records events"

    USERS {
        string id PK
        string email UK
        string username UK
        text password_hash
        enum role
        datetime email_verified_at
        int failed_logins
        datetime locked_until
    }
    REFRESH_TOKENS {
        string id PK
        string user_id FK
        string family_id
        string token_hash UK
        string replaced_by
        datetime expires_at
        datetime revoked_at
        string ip_address
        text user_agent
    }
    OAUTH_ACCOUNTS {
        string id PK
        string user_id FK
        enum provider
        string provider_user_id
        string provider_email
    }
    AUTH_TOKENS {
        string id PK
        string user_id FK
        enum purpose
        string token_hash UK
        datetime expires_at
        datetime used_at
    }
    AUDIT_LOG {
        int id PK
        string actor_id
        string action
        text target
        string ip
        datetime created_at
    }
```

---

## 8. Implementation Map

| Layer | File | Responsibility |
| --- | --- | --- |
| App & Middleware | [main.py](file:///c:/Users/Lingeswaran/Downloads/CubeDSA-main/CubeDSA-main/backend/app/main.py) | CORS, body size cap (`413`), security headers, exception handlers, prod docs disablement |
| Config | [config.py](file:///c:/Users/Lingeswaran/Downloads/CubeDSA-main/CubeDSA-main/backend/app/config.py) | Env settings with `repr=False` on all secrets |
| Security Core | [security.py](file:///c:/Users/Lingeswaran/Downloads/CubeDSA-main/CubeDSA-main/backend/app/common/security.py) | Argon2id + pepper, breached/leetspeak password checks, constant-time verify, JWT claims |
| Rate Limiter | [rate_limit.py](file:///c:/Users/Lingeswaran/Downloads/CubeDSA-main/CubeDSA-main/backend/app/common/rate_limit.py) | Sliding-window rate limiting |
| Error Handling | [errors.py](file:///c:/Users/Lingeswaran/Downloads/CubeDSA-main/CubeDSA-main/backend/app/common/errors.py) | Standard `{ statusCode, code, message, details }` without input echo or stack traces |
| OAuth Service | [oauth.py](file:///c:/Users/Lingeswaran/Downloads/CubeDSA-main/CubeDSA-main/backend/app/services/oauth.py) | Google & GitHub OAuth 2.0 exchange, state verification, user linking |
| Auth Routes | [auth.py](file:///c:/Users/Lingeswaran/Downloads/CubeDSA-main/CubeDSA-main/backend/app/api/v1/auth.py) | Register, verify email, login, refresh, logout, forgot/reset password, OAuth |
| Session Routes | [users.py](file:///c:/Users/Lingeswaran/Downloads/CubeDSA-main/CubeDSA-main/backend/app/api/v1/users.py) | Profile, preferences, active session listing, IDOR-safe session revocation |
| Schemas & Models | [auth.py (schemas)](file:///c:/Users/Lingeswaran/Downloads/CubeDSA-main/CubeDSA-main/backend/app/schemas/auth.py), [models.py](file:///c:/Users/Lingeswaran/Downloads/CubeDSA-main/CubeDSA-main/backend/db/models.py) | `StrictSchema` DTOs and SQLAlchemy 2 ORM tables |
