from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.common.security import reject_control_chars, validate_password_strength


class StrictSchema(BaseModel):
    model_config = ConfigDict(extra="forbid")


class RegisterRequest(StrictSchema):
    email: EmailStr
    username: str = Field(min_length=3, max_length=30, pattern=r"^[a-zA-Z0-9_-]+$")
    password: str = Field(min_length=10, max_length=128)

    @field_validator("username")
    @classmethod
    def check_username(cls, value: str) -> str:
        return reject_control_chars(value, "username")

    @model_validator(mode="after")
    def check_password_context(self) -> "RegisterRequest":
        validate_password_strength(
            self.password,
            email=str(self.email),
            username=self.username,
        )
        return self


class LoginRequest(StrictSchema):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("password")
    @classmethod
    def check_password_chars(cls, value: str) -> str:
        return reject_control_chars(value, "password")


class RefreshRequest(StrictSchema):
    refresh_token: str | None = Field(default=None, max_length=512)

    @field_validator("refresh_token")
    @classmethod
    def check_token_chars(cls, value: str | None) -> str | None:
        if value is not None:
            return reject_control_chars(value, "refresh_token")
        return value


class VerifyEmailRequest(StrictSchema):
    token: str = Field(min_length=16, max_length=256)

    @field_validator("token")
    @classmethod
    def check_token_chars(cls, value: str) -> str:
        return reject_control_chars(value, "token")


class ForgotPasswordRequest(StrictSchema):
    email: EmailStr


class ResetPasswordRequest(StrictSchema):
    token: str = Field(min_length=16, max_length=256)
    new_password: str = Field(min_length=10, max_length=128)

    @field_validator("token")
    @classmethod
    def check_token_chars(cls, value: str) -> str:
        return reject_control_chars(value, "token")

    @field_validator("new_password")
    @classmethod
    def check_password_strength(cls, value: str) -> str:
        return validate_password_strength(value)


class UserPreferencesUpdate(StrictSchema):
    preferred_language: str | None = Field(default=None, max_length=20)
    ai_mode_default: bool | None = None
    reduced_motion: bool | None = None
    low_power_visualization: bool | None = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: EmailStr
    username: str
    role: str
    avatar_url: str | None = None
    preferred_language: str
    ai_mode_default: bool
    reduced_motion: bool
    low_power_visualization: bool
    email_verified_at: datetime | None = None
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


class MessageResponse(BaseModel):
    message: str


class OAuthProvidersOut(BaseModel):
    google: bool
    github: bool


class OAuthAuthorizeOut(BaseModel):
    provider: str
    authorize_url: str


class SessionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    family_id: str
    user_agent: str | None = None
    ip_address: str | None = None
    created_at: datetime
    expires_at: datetime
    is_current: bool = False
