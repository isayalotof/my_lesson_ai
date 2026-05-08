"""User schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class UserPreferences(BaseModel):
    """User preferences schema."""

    language: str = "ru"
    theme: str = "light"
    email_notifications: bool = True
    lesson_reminders: bool = True
    weekly_reports: bool = True
    default_lesson_duration: int = 60


class UserBase(BaseModel):
    """Base user schema."""

    email: EmailStr
    full_name: str = Field(min_length=2, max_length=255)
    phone: str | None = Field(default=None, max_length=20)
    timezone: str = "Europe/Moscow"


class UserCreate(UserBase):
    """User creation schema."""

    password: str = Field(min_length=8, max_length=100)


class UserUpdate(BaseModel):
    """User update schema."""

    full_name: str | None = Field(default=None, min_length=2, max_length=255)
    phone: str | None = Field(default=None, max_length=20)
    timezone: str | None = None
    avatar_url: str | None = Field(default=None, max_length=500)
    preferences: UserPreferences | None = None


class UserResponse(BaseModel):
    """User response schema."""

    id: UUID
    email: str
    full_name: str
    avatar_url: str | None
    phone: str | None
    timezone: str
    is_active: bool
    is_verified: bool
    created_at: datetime
    updated_at: datetime
    last_login_at: datetime | None

    model_config = {"from_attributes": True}


class UserWithSubscription(UserResponse):
    """User response with subscription info."""

    subscription: "SubscriptionResponse | None" = None


# Avoid circular import
from app.schemas.subscription import SubscriptionResponse  # noqa: E402

UserWithSubscription.model_rebuild()
