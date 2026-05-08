"""Template schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field


class TemplateBase(BaseModel):
    """Base template schema."""

    name: str = Field(min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    subject: str = Field(min_length=1, max_length=100)
    default_topic: str | None = Field(default=None, max_length=200)
    default_duration_minutes: int | None = Field(default=None, ge=1, le=480)
    notes_template: str | None = Field(default=None, max_length=10000)
    homework_template: str | None = Field(default=None, max_length=10000)
    tags: list[str] | None = None


class TemplateCreate(TemplateBase):
    """Template creation schema."""

    pass


class TemplateUpdate(BaseModel):
    """Template update schema."""

    name: str | None = Field(default=None, min_length=1, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    subject: str | None = Field(default=None, min_length=1, max_length=100)
    default_topic: str | None = Field(default=None, max_length=200)
    default_duration_minutes: int | None = Field(default=None, ge=1, le=480)
    notes_template: str | None = Field(default=None, max_length=10000)
    homework_template: str | None = Field(default=None, max_length=10000)
    tags: list[str] | None = None


class TemplateResponse(BaseModel):
    """Template response schema."""

    id: UUID
    user_id: UUID
    name: str
    description: str | None
    subject: str
    default_topic: str | None
    default_duration_minutes: int | None
    notes_template: str | None
    homework_template: str | None
    tags: list[str] | None
    use_count: int
    last_used_at: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
