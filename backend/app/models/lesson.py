"""Lesson and LessonMaterial models."""

import uuid
from datetime import datetime
from enum import Enum

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class ProcessingStatus(str, Enum):
    """Lesson processing status."""

    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class InputType(str, Enum):
    """Lesson input type."""

    TEXT = "text"
    AUDIO = "audio"
    VIDEO = "video"


class MaterialType(str, Enum):
    """Generated material type."""

    LESSON_NOTES = "lesson_notes"
    HOMEWORK = "homework"
    PARENT_REPORT = "parent_report"
    SUMMARY = "summary"


class Lesson(Base):
    """Lesson model."""

    __tablename__ = "lessons"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Lesson info
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    subject: Mapped[str] = mapped_column(String(100), nullable=False)
    topic: Mapped[str | None] = mapped_column(String(255), nullable=True)
    lesson_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    duration_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Input data
    input_type: Mapped[str] = mapped_column(
        String(20),
        default=InputType.TEXT.value,
        nullable=False,
    )
    input_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    input_file_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    input_file_name: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Transcription
    transcription: Mapped[str | None] = mapped_column(Text, nullable=True)
    transcription_language: Mapped[str | None] = mapped_column(String(10), nullable=True)

    # Processing
    status: Mapped[str] = mapped_column(
        String(20),
        default=ProcessingStatus.PENDING.value,
        nullable=False,
        index=True,
    )
    processing_started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    processing_completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    processing_error: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="lessons")  # type: ignore  # noqa: F821
    student: Mapped["Student"] = relationship("Student", back_populates="lessons")  # type: ignore  # noqa: F821
    materials: Mapped[list["LessonMaterial"]] = relationship(
        "LessonMaterial",
        back_populates="lesson",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<Lesson {self.title}>"


class LessonMaterial(Base):
    """Generated lesson material model."""

    __tablename__ = "lesson_materials"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    lesson_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("lessons.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Material info
    material_type: Mapped[str] = mapped_column(String(50), nullable=False)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)

    # Metadata
    word_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    ai_model: Mapped[str | None] = mapped_column(String(100), nullable=True)
    generation_time_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    lesson: Mapped["Lesson"] = relationship("Lesson", back_populates="materials")

    def __repr__(self) -> str:
        return f"<LessonMaterial {self.material_type}: {self.title}>"
