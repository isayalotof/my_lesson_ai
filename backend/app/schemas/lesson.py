"""Lesson schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.lesson import InputType, MaterialType, ProcessingStatus


class LessonMaterialResponse(BaseModel):
    """Lesson material response schema."""

    id: UUID
    lesson_id: UUID
    material_type: str
    title: str
    content: str
    word_count: int | None
    ai_model: str | None
    generation_time_ms: int | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class LessonBase(BaseModel):
    """Base lesson schema."""

    title: str = Field(min_length=1, max_length=255)
    subject: str = Field(min_length=1, max_length=100)
    topic: str | None = Field(default=None, max_length=255)
    lesson_date: datetime
    duration_minutes: int | None = Field(default=None, ge=1, le=480)


class LessonCreate(LessonBase):
    """Lesson creation schema."""

    student_id: UUID
    input_type: InputType = InputType.TEXT
    input_text: str | None = None

    # These are set when uploading files
    input_file_url: str | None = None
    input_file_name: str | None = None

    # Materials to generate
    generate_notes: bool = True
    generate_homework: bool = True
    generate_parent_report: bool = True


class LessonUpdate(BaseModel):
    """Lesson update schema."""

    title: str | None = Field(default=None, min_length=1, max_length=255)
    subject: str | None = Field(default=None, min_length=1, max_length=100)
    topic: str | None = Field(default=None, max_length=255)
    lesson_date: datetime | None = None
    duration_minutes: int | None = Field(default=None, ge=1, le=480)
    input_text: str | None = None


class LessonResponse(BaseModel):
    """Lesson response schema."""

    id: UUID
    user_id: UUID
    student_id: UUID
    title: str
    subject: str
    topic: str | None
    lesson_date: datetime
    duration_minutes: int | None
    input_type: str
    input_text: str | None
    input_file_url: str | None
    input_file_name: str | None
    transcription: str | None
    status: str
    processing_started_at: datetime | None
    processing_completed_at: datetime | None
    processing_error: str | None
    created_at: datetime
    updated_at: datetime
    materials: list[LessonMaterialResponse] = []

    # Related data
    student_name: str | None = None

    model_config = {"from_attributes": True}


class LessonListResponse(BaseModel):
    """Lesson list response schema."""

    items: list[LessonResponse]
    total: int
    page: int
    per_page: int
    pages: int


class LessonProcessingStatus(BaseModel):
    """Lesson processing status schema."""

    lesson_id: UUID
    status: ProcessingStatus
    progress: int = 0  # 0-100
    current_step: str | None = None
    error: str | None = None


class GenerateMaterialRequest(BaseModel):
    """Request to generate specific material."""

    material_type: MaterialType
    regenerate: bool = False


class MaterialUpdateRequest(BaseModel):
    """Request to update material content."""

    content: str = Field(min_length=1)
