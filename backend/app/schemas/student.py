"""Student schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class StudentBase(BaseModel):
    """Base student schema."""

    full_name: str = Field(min_length=2, max_length=255)
    grade_level: str | None = None
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=20)
    parent_name: str | None = Field(default=None, max_length=255)
    parent_email: EmailStr | None = None
    parent_phone: str | None = Field(default=None, max_length=20)
    subjects: list[str] | None = None
    notes: str | None = None


class StudentCreate(StudentBase):
    """Student creation schema."""

    pass


class StudentUpdate(BaseModel):
    """Student update schema."""

    full_name: str | None = Field(default=None, min_length=2, max_length=255)
    grade_level: str | None = None
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=20)
    avatar_url: str | None = Field(default=None, max_length=500)
    parent_name: str | None = Field(default=None, max_length=255)
    parent_email: EmailStr | None = None
    parent_phone: str | None = Field(default=None, max_length=20)
    subjects: list[str] | None = None
    notes: str | None = None


class StudentResponse(BaseModel):
    """Student response schema."""

    id: UUID
    user_id: UUID
    full_name: str
    avatar_url: str | None
    grade_level: str | None
    email: str | None
    phone: str | None
    parent_name: str | None
    parent_email: str | None
    parent_phone: str | None
    subjects: list[str] | None
    notes: str | None
    total_lessons: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class StudentListResponse(BaseModel):
    """Student list response schema."""

    items: list[StudentResponse]
    total: int
    page: int
    per_page: int
    pages: int


class StudentStats(BaseModel):
    """Student statistics schema."""

    total_lessons: int
    completed_lessons: int
    total_duration_minutes: int
    subjects: list[str]
    last_lesson_date: datetime | None
