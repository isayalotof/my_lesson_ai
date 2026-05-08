"""Lesson processing background tasks."""

import asyncio
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import selectinload

from app.config import settings
from app.models.lesson import (
    Lesson,
    LessonMaterial,
    MaterialType,
    ProcessingStatus,
)
from app.services.ai import AIService
from app.tasks.celery_app import celery_app


async def _process_lesson_async(
    lesson_id: str,
    generate_notes: bool = True,
    generate_homework: bool = True,
    generate_parent_report: bool = True,
) -> dict:
    """Async implementation of lesson processing."""
    engine = create_async_engine(str(settings.database_url))

    async with AsyncSession(engine) as db:
        # Fetch lesson with student
        result = await db.execute(
            select(Lesson)
            .options(selectinload(Lesson.student))
            .where(Lesson.id == UUID(lesson_id))
        )
        lesson = result.scalar_one_or_none()

        if not lesson:
            return {"status": "error", "message": "Lesson not found"}

        try:
            # Update status to processing
            lesson.status = ProcessingStatus.PROCESSING.value
            lesson.processing_started_at = datetime.now(timezone.utc)
            await db.commit()

            ai_service = AIService()

            # Get content (transcription or input text)
            content = lesson.transcription or lesson.input_text or ""

            if not content:
                raise ValueError("No content available for processing")

            # Determine which materials to generate
            material_types = []
            if generate_notes:
                material_types.append(MaterialType.LESSON_NOTES)
            if generate_homework:
                material_types.append(MaterialType.HOMEWORK)
            if generate_parent_report:
                material_types.append(MaterialType.PARENT_REPORT)

            generated_materials = []

            for material_type in material_types:
                # Generate material
                result = await ai_service.generate_material(
                    material_type=material_type,
                    lesson_content=content,
                    student_name=lesson.student.full_name,
                    subject=lesson.subject,
                    topic=lesson.topic,
                )

                # Create material record
                material = LessonMaterial(
                    lesson_id=lesson.id,
                    material_type=material_type.value,
                    title=f"{material_type.value} - {lesson.title}",
                    content=result["content"],
                    word_count=result["word_count"],
                    ai_model=result["ai_model"],
                    generation_time_ms=result["generation_time_ms"],
                )
                db.add(material)
                generated_materials.append(material_type.value)

            # Update lesson status
            lesson.status = ProcessingStatus.COMPLETED.value
            lesson.processing_completed_at = datetime.now(timezone.utc)
            await db.commit()

            return {
                "status": "success",
                "lesson_id": lesson_id,
                "materials_generated": generated_materials,
            }

        except Exception as e:
            # Update lesson with error
            lesson.status = ProcessingStatus.FAILED.value
            lesson.processing_error = str(e)
            await db.commit()

            return {
                "status": "error",
                "lesson_id": lesson_id,
                "message": str(e),
            }


@celery_app.task(
    name="process_lesson",
    bind=True,
    max_retries=3,
    default_retry_delay=60,
)
def process_lesson_task(
    self,
    lesson_id: str,
    generate_notes: bool = True,
    generate_homework: bool = True,
    generate_parent_report: bool = True,
) -> dict:
    """
    Celery task to process a lesson and generate materials.

    Args:
        lesson_id: UUID of the lesson to process
        generate_notes: Whether to generate lesson notes
        generate_homework: Whether to generate homework
        generate_parent_report: Whether to generate parent report

    Returns:
        Dict with processing result
    """
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

    return loop.run_until_complete(
        _process_lesson_async(
            lesson_id=lesson_id,
            generate_notes=generate_notes,
            generate_homework=generate_homework,
            generate_parent_report=generate_parent_report,
        )
    )


@celery_app.task(name="transcribe_audio")
def transcribe_audio_task(lesson_id: str, file_path: str) -> dict:
    """
    Celery task to transcribe audio file.

    Args:
        lesson_id: UUID of the lesson
        file_path: Path to the audio file

    Returns:
        Dict with transcription result
    """

    async def _transcribe() -> dict:
        engine = create_async_engine(str(settings.database_url))

        async with AsyncSession(engine) as db:
            result = await db.execute(
                select(Lesson).where(Lesson.id == UUID(lesson_id))
            )
            lesson = result.scalar_one_or_none()

            if not lesson:
                return {"status": "error", "message": "Lesson not found"}

            try:
                ai_service = AIService()
                transcription = await ai_service.transcribe_audio(file_path)

                lesson.transcription = transcription
                lesson.transcription_language = "ru"
                await db.commit()

                return {
                    "status": "success",
                    "lesson_id": lesson_id,
                    "transcription_length": len(transcription),
                }

            except Exception as e:
                return {
                    "status": "error",
                    "lesson_id": lesson_id,
                    "message": str(e),
                }

    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

    return loop.run_until_complete(_transcribe())
