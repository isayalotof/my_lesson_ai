"""Lesson routes."""

from datetime import datetime, timezone
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, Query, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.api.deps import CurrentUser, CurrentUserWithSub, DbSession
from app.core.exceptions import (
    ForbiddenException,
    NotFoundException,
    SubscriptionLimitException,
)
from app.models.lesson import (
    InputType,
    Lesson,
    LessonMaterial,
    MaterialType,
    ProcessingStatus,
)
from app.models.student import Student
from app.schemas.common import MessageResponse
from app.schemas.lesson import (
    GenerateMaterialRequest,
    LessonCreate,
    LessonListResponse,
    LessonMaterialResponse,
    LessonResponse,
    LessonUpdate,
    MaterialUpdateRequest,
)
from app.services.ai import AIService
from app.services.storage import StorageService
from app.services.transcription import TranscriptionService

router = APIRouter(prefix="/lessons", tags=["Lessons"])


def get_storage_service() -> StorageService:
    return StorageService()


def get_ai_service() -> AIService:
    return AIService()


async def process_lesson_background(
    lesson_id: UUID,
    db_url: str,
    generate_notes: bool = True,
    generate_homework: bool = True,
    generate_parent_report: bool = True,
) -> None:
    """Background task to process lesson and generate materials."""
    # This would be replaced with Celery task in production
    from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

    engine = create_async_engine(db_url)
    async with AsyncSession(engine) as db:
        result = await db.execute(
            select(Lesson)
            .options(selectinload(Lesson.student))
            .where(Lesson.id == lesson_id)
        )
        lesson = result.scalar_one_or_none()

        if not lesson:
            return

        try:
            lesson.status = ProcessingStatus.PROCESSING.value
            lesson.processing_started_at = datetime.now(timezone.utc)
            await db.commit()

            ai_service = AIService()
            content = lesson.transcription or lesson.input_text or ""

            material_types = []
            if generate_notes:
                material_types.append(MaterialType.LESSON_NOTES)
            if generate_homework:
                material_types.append(MaterialType.HOMEWORK)
            if generate_parent_report:
                material_types.append(MaterialType.PARENT_REPORT)

            for material_type in material_types:
                result = await ai_service.generate_material(
                    material_type=material_type,
                    lesson_content=content,
                    student_name=lesson.student.full_name,
                    subject=lesson.subject,
                    topic=lesson.topic,
                )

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

            lesson.status = ProcessingStatus.COMPLETED.value
            lesson.processing_completed_at = datetime.now(timezone.utc)
            await db.commit()

        except Exception as e:
            lesson.status = ProcessingStatus.FAILED.value
            lesson.processing_error = str(e)
            await db.commit()


async def process_lesson_with_transcription(
    lesson_id: UUID,
    db_url: str,
    generate_notes: bool = True,
    generate_homework: bool = True,
    generate_parent_report: bool = True,
) -> None:
    """Background task to transcribe audio/video and generate materials."""
    from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

    engine = create_async_engine(db_url)
    async with AsyncSession(engine) as db:
        result = await db.execute(
            select(Lesson)
            .options(selectinload(Lesson.student))
            .where(Lesson.id == lesson_id)
        )
        lesson = result.scalar_one_or_none()

        if not lesson:
            return

        try:
            lesson.status = ProcessingStatus.PROCESSING.value
            lesson.processing_started_at = datetime.now(timezone.utc)
            await db.commit()

            # Transcribe the file
            transcription_service = TranscriptionService()
            storage_service = StorageService()

            if lesson.input_file_url:
                # Download file for transcription
                file_content = await storage_service.download_file(lesson.input_file_url)
                transcription = await transcription_service.transcribe(
                    file_content,
                    lesson.input_file_name or "audio.mp3"
                )
                lesson.transcription = transcription
                await db.commit()

            # Generate materials
            ai_service = AIService()
            content = lesson.transcription or lesson.input_text or ""

            if not content:
                lesson.status = ProcessingStatus.COMPLETED.value
                lesson.processing_completed_at = datetime.now(timezone.utc)
                await db.commit()
                return

            material_types = []
            if generate_notes:
                material_types.append(MaterialType.LESSON_NOTES)
            if generate_homework:
                material_types.append(MaterialType.HOMEWORK)
            if generate_parent_report:
                material_types.append(MaterialType.PARENT_REPORT)

            for material_type in material_types:
                result = await ai_service.generate_material(
                    material_type=material_type,
                    lesson_content=content,
                    student_name=lesson.student.full_name,
                    subject=lesson.subject,
                    topic=lesson.topic,
                )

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

            lesson.status = ProcessingStatus.COMPLETED.value
            lesson.processing_completed_at = datetime.now(timezone.utc)
            await db.commit()

        except Exception as e:
            lesson.status = ProcessingStatus.FAILED.value
            lesson.processing_error = str(e)
            await db.commit()


@router.get("", response_model=LessonListResponse)
async def list_lessons(
    user: CurrentUser,
    db: DbSession,
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100),
    student_id: UUID | None = Query(default=None),
    status: str | None = Query(default=None),
    subject: str | None = Query(default=None),
    date_from: datetime | None = Query(default=None),
    date_to: datetime | None = Query(default=None),
) -> LessonListResponse:
    """List all lessons for current user."""
    query = (
        select(Lesson)
        .options(selectinload(Lesson.student), selectinload(Lesson.materials))
        .where(Lesson.user_id == user.id)
    )

    if student_id:
        query = query.where(Lesson.student_id == student_id)
    if status:
        query = query.where(Lesson.status == status)
    if subject:
        query = query.where(Lesson.subject == subject)
    if date_from:
        query = query.where(Lesson.lesson_date >= date_from)
    if date_to:
        query = query.where(Lesson.lesson_date <= date_to)

    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Apply pagination
    query = query.order_by(Lesson.lesson_date.desc())
    query = query.offset((page - 1) * per_page).limit(per_page)

    result = await db.execute(query)
    lessons = result.scalars().all()

    items = []
    for lesson in lessons:
        lesson_response = LessonResponse(
            id=lesson.id,
            user_id=lesson.user_id,
            student_id=lesson.student_id,
            title=lesson.title,
            subject=lesson.subject,
            topic=lesson.topic,
            lesson_date=lesson.lesson_date,
            duration_minutes=lesson.duration_minutes,
            input_type=lesson.input_type,
            input_text=lesson.input_text,
            input_file_url=lesson.input_file_url,
            input_file_name=lesson.input_file_name,
            transcription=lesson.transcription,
            status=lesson.status,
            processing_started_at=lesson.processing_started_at,
            processing_completed_at=lesson.processing_completed_at,
            processing_error=lesson.processing_error,
            created_at=lesson.created_at,
            updated_at=lesson.updated_at,
            materials=[
                LessonMaterialResponse.model_validate(m) for m in lesson.materials
            ],
            student_name=lesson.student.full_name if lesson.student else None,
        )
        items.append(lesson_response)

    pages = (total + per_page - 1) // per_page if per_page > 0 else 0

    return LessonListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=pages,
    )


@router.post("", response_model=LessonResponse, status_code=201)
async def create_lesson(
    data: LessonCreate,
    user_sub: CurrentUserWithSub,
    db: DbSession,
    background_tasks: BackgroundTasks,
) -> LessonResponse:
    """Create a new lesson and start processing."""
    user, subscription = user_sub

    # Check subscription limits
    if not subscription.can_create_lesson:
        raise SubscriptionLimitException(
            message="Monthly lesson limit reached. Please upgrade your plan.",
            details={
                "limit": subscription.lessons_limit,
                "used": subscription.lessons_used,
            },
        )

    # Verify student belongs to user
    result = await db.execute(
        select(Student).where(Student.id == data.student_id)
    )
    student = result.scalar_one_or_none()

    if not student or student.user_id != user.id:
        raise NotFoundException(message="Student not found")

    lesson = Lesson(
        user_id=user.id,
        student_id=data.student_id,
        title=data.title,
        subject=data.subject,
        topic=data.topic,
        lesson_date=data.lesson_date,
        duration_minutes=data.duration_minutes,
        input_type=data.input_type.value,
        input_text=data.input_text,
        input_file_url=data.input_file_url,
        input_file_name=data.input_file_name,
        status=ProcessingStatus.PENDING.value,
    )
    db.add(lesson)

    # Update usage
    subscription.lessons_used += 1
    student.total_lessons += 1

    await db.commit()
    await db.refresh(lesson)

    # Start background processing if we have content
    if data.input_text or data.input_file_url:
        from app.config import settings

        background_tasks.add_task(
            process_lesson_background,
            lesson.id,
            str(settings.database_url),
            data.generate_notes,
            data.generate_homework,
            data.generate_parent_report,
        )

    return LessonResponse(
        id=lesson.id,
        user_id=lesson.user_id,
        student_id=lesson.student_id,
        title=lesson.title,
        subject=lesson.subject,
        topic=lesson.topic,
        lesson_date=lesson.lesson_date,
        duration_minutes=lesson.duration_minutes,
        input_type=lesson.input_type,
        input_text=lesson.input_text,
        input_file_url=lesson.input_file_url,
        input_file_name=lesson.input_file_name,
        transcription=lesson.transcription,
        status=lesson.status,
        processing_started_at=lesson.processing_started_at,
        processing_completed_at=lesson.processing_completed_at,
        processing_error=lesson.processing_error,
        created_at=lesson.created_at,
        updated_at=lesson.updated_at,
        materials=[],
        student_name=student.full_name,
    )


@router.get("/{lesson_id}", response_model=LessonResponse)
async def get_lesson(
    lesson_id: UUID,
    user: CurrentUser,
    db: DbSession,
) -> LessonResponse:
    """Get a specific lesson with materials."""
    result = await db.execute(
        select(Lesson)
        .options(selectinload(Lesson.student), selectinload(Lesson.materials))
        .where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise NotFoundException(message="Lesson not found")

    if lesson.user_id != user.id:
        raise ForbiddenException(message="Access denied")

    return LessonResponse(
        id=lesson.id,
        user_id=lesson.user_id,
        student_id=lesson.student_id,
        title=lesson.title,
        subject=lesson.subject,
        topic=lesson.topic,
        lesson_date=lesson.lesson_date,
        duration_minutes=lesson.duration_minutes,
        input_type=lesson.input_type,
        input_text=lesson.input_text,
        input_file_url=lesson.input_file_url,
        input_file_name=lesson.input_file_name,
        transcription=lesson.transcription,
        status=lesson.status,
        processing_started_at=lesson.processing_started_at,
        processing_completed_at=lesson.processing_completed_at,
        processing_error=lesson.processing_error,
        created_at=lesson.created_at,
        updated_at=lesson.updated_at,
        materials=[
            LessonMaterialResponse.model_validate(m) for m in lesson.materials
        ],
        student_name=lesson.student.full_name if lesson.student else None,
    )


@router.patch("/{lesson_id}", response_model=LessonResponse)
async def update_lesson(
    lesson_id: UUID,
    data: LessonUpdate,
    user: CurrentUser,
    db: DbSession,
) -> LessonResponse:
    """Update a lesson."""
    result = await db.execute(
        select(Lesson)
        .options(selectinload(Lesson.student), selectinload(Lesson.materials))
        .where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise NotFoundException(message="Lesson not found")

    if lesson.user_id != user.id:
        raise ForbiddenException(message="Access denied")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(lesson, field, value)

    await db.commit()
    await db.refresh(lesson)

    return LessonResponse(
        id=lesson.id,
        user_id=lesson.user_id,
        student_id=lesson.student_id,
        title=lesson.title,
        subject=lesson.subject,
        topic=lesson.topic,
        lesson_date=lesson.lesson_date,
        duration_minutes=lesson.duration_minutes,
        input_type=lesson.input_type,
        input_text=lesson.input_text,
        input_file_url=lesson.input_file_url,
        input_file_name=lesson.input_file_name,
        transcription=lesson.transcription,
        status=lesson.status,
        processing_started_at=lesson.processing_started_at,
        processing_completed_at=lesson.processing_completed_at,
        processing_error=lesson.processing_error,
        created_at=lesson.created_at,
        updated_at=lesson.updated_at,
        materials=[
            LessonMaterialResponse.model_validate(m) for m in lesson.materials
        ],
        student_name=lesson.student.full_name if lesson.student else None,
    )


@router.delete("/{lesson_id}", response_model=MessageResponse)
async def delete_lesson(
    lesson_id: UUID,
    user: CurrentUser,
    db: DbSession,
) -> MessageResponse:
    """Delete a lesson and its materials."""
    result = await db.execute(
        select(Lesson).where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise NotFoundException(message="Lesson not found")

    if lesson.user_id != user.id:
        raise ForbiddenException(message="Access denied")

    await db.delete(lesson)
    await db.commit()

    return MessageResponse(message="Lesson deleted successfully")


@router.post("/with-file", response_model=LessonResponse, status_code=201)
async def create_lesson_with_file(
    user_sub: CurrentUserWithSub,
    db: DbSession,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    student_id: str = Form(...),
    title: str = Form(...),
    subject: str = Form(...),
    lesson_date: str = Form(...),
    topic: str = Form(None),
    duration_minutes: int = Form(None),
    generate_notes: bool = Form(True),
    generate_homework: bool = Form(True),
    generate_parent_report: bool = Form(False),
    storage: Annotated[StorageService, Depends(get_storage_service)] = None,
) -> LessonResponse:
    """Create a new lesson with file upload in one request."""
    from uuid import UUID as UUID_type
    from datetime import datetime

    user, subscription = user_sub

    # Check subscription limits
    if not subscription.can_create_lesson:
        raise SubscriptionLimitException(
            message="Monthly lesson limit reached. Please upgrade your plan.",
            details={
                "limit": subscription.lessons_limit,
                "used": subscription.lessons_used,
            },
        )

    # Parse student_id
    try:
        parsed_student_id = UUID_type(student_id)
    except ValueError:
        raise ValueError("Invalid student_id format")

    # Verify student belongs to user
    result = await db.execute(
        select(Student).where(Student.id == parsed_student_id)
    )
    student = result.scalar_one_or_none()

    if not student or student.user_id != user.id:
        raise NotFoundException(message="Student not found")

    # Parse lesson_date
    try:
        parsed_lesson_date = datetime.fromisoformat(lesson_date.replace('Z', '+00:00'))
    except ValueError:
        parsed_lesson_date = datetime.strptime(lesson_date, "%Y-%m-%d")

    # Determine file type and upload
    if not file.filename:
        raise ValueError("No filename provided")

    ext = file.filename.lower().split(".")[-1]
    if ext in ["mp3", "wav", "m4a", "ogg", "webm"]:
        url = await storage.upload_audio(file.file, file.filename, str(user.id))
        input_type = InputType.AUDIO.value
    elif ext in ["mp4", "mov", "avi"]:
        url = await storage.upload_video(file.file, file.filename, str(user.id))
        input_type = InputType.VIDEO.value
    else:
        raise ValueError(f"Unsupported file type: {ext}")

    lesson = Lesson(
        user_id=user.id,
        student_id=parsed_student_id,
        title=title,
        subject=subject,
        topic=topic,
        lesson_date=parsed_lesson_date,
        duration_minutes=duration_minutes,
        input_type=input_type,
        input_file_url=url,
        input_file_name=file.filename,
        status=ProcessingStatus.PENDING.value,
    )
    db.add(lesson)

    # Update usage
    subscription.lessons_used += 1
    student.total_lessons += 1

    await db.commit()
    await db.refresh(lesson)

    # Start background processing (transcription + generation)
    from app.config import settings

    background_tasks.add_task(
        process_lesson_with_transcription,
        lesson.id,
        str(settings.database_url),
        generate_notes,
        generate_homework,
        generate_parent_report,
    )

    return LessonResponse(
        id=lesson.id,
        user_id=lesson.user_id,
        student_id=lesson.student_id,
        title=lesson.title,
        subject=lesson.subject,
        topic=lesson.topic,
        lesson_date=lesson.lesson_date,
        duration_minutes=lesson.duration_minutes,
        input_type=lesson.input_type,
        input_text=lesson.input_text,
        input_file_url=lesson.input_file_url,
        input_file_name=lesson.input_file_name,
        transcription=lesson.transcription,
        status=lesson.status,
        processing_started_at=lesson.processing_started_at,
        processing_completed_at=lesson.processing_completed_at,
        processing_error=lesson.processing_error,
        created_at=lesson.created_at,
        updated_at=lesson.updated_at,
        materials=[],
        student_name=student.full_name,
    )


@router.post("/{lesson_id}/upload", response_model=LessonResponse)
async def upload_lesson_file(
    lesson_id: UUID,
    user: CurrentUser,
    db: DbSession,
    file: UploadFile = File(...),
    storage: Annotated[StorageService, Depends(get_storage_service)] = None,
) -> LessonResponse:
    """Upload audio/video file for a lesson."""
    result = await db.execute(
        select(Lesson)
        .options(selectinload(Lesson.student), selectinload(Lesson.materials))
        .where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise NotFoundException(message="Lesson not found")

    if lesson.user_id != user.id:
        raise ForbiddenException(message="Access denied")

    if not file.filename:
        raise ValueError("No filename provided")

    # Determine file type and upload
    ext = file.filename.lower().split(".")[-1]
    if ext in ["mp3", "wav", "m4a", "ogg", "webm"]:
        url = await storage.upload_audio(file.file, file.filename, str(user.id))
        lesson.input_type = InputType.AUDIO.value
    elif ext in ["mp4", "mov", "avi"]:
        url = await storage.upload_video(file.file, file.filename, str(user.id))
        lesson.input_type = InputType.VIDEO.value
    else:
        raise ValueError(f"Unsupported file type: {ext}")

    lesson.input_file_url = url
    lesson.input_file_name = file.filename

    await db.commit()
    await db.refresh(lesson)

    return LessonResponse(
        id=lesson.id,
        user_id=lesson.user_id,
        student_id=lesson.student_id,
        title=lesson.title,
        subject=lesson.subject,
        topic=lesson.topic,
        lesson_date=lesson.lesson_date,
        duration_minutes=lesson.duration_minutes,
        input_type=lesson.input_type,
        input_text=lesson.input_text,
        input_file_url=lesson.input_file_url,
        input_file_name=lesson.input_file_name,
        transcription=lesson.transcription,
        status=lesson.status,
        processing_started_at=lesson.processing_started_at,
        processing_completed_at=lesson.processing_completed_at,
        processing_error=lesson.processing_error,
        created_at=lesson.created_at,
        updated_at=lesson.updated_at,
        materials=[
            LessonMaterialResponse.model_validate(m) for m in lesson.materials
        ],
        student_name=lesson.student.full_name if lesson.student else None,
    )


@router.post("/{lesson_id}/materials", response_model=LessonMaterialResponse)
async def generate_material(
    lesson_id: UUID,
    data: GenerateMaterialRequest,
    user: CurrentUser,
    db: DbSession,
    ai: Annotated[AIService, Depends(get_ai_service)] = None,
) -> LessonMaterialResponse:
    """Generate a specific material for a lesson."""
    result = await db.execute(
        select(Lesson)
        .options(selectinload(Lesson.student), selectinload(Lesson.materials))
        .where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise NotFoundException(message="Lesson not found")

    if lesson.user_id != user.id:
        raise ForbiddenException(message="Access denied")

    content = lesson.transcription or lesson.input_text or ""
    if not content:
        raise ValueError("No lesson content available for generation")

    # Check if material already exists
    existing = next(
        (m for m in lesson.materials if m.material_type == data.material_type.value),
        None,
    )

    if existing and not data.regenerate:
        return LessonMaterialResponse.model_validate(existing)

    # Generate new material
    result = await ai.generate_material(
        material_type=data.material_type,
        lesson_content=content,
        student_name=lesson.student.full_name,
        subject=lesson.subject,
        topic=lesson.topic,
    )

    if existing:
        existing.content = result["content"]
        existing.word_count = result["word_count"]
        existing.ai_model = result["ai_model"]
        existing.generation_time_ms = result["generation_time_ms"]
        await db.commit()
        await db.refresh(existing)
        return LessonMaterialResponse.model_validate(existing)
    else:
        material = LessonMaterial(
            lesson_id=lesson.id,
            material_type=data.material_type.value,
            title=f"{data.material_type.value} - {lesson.title}",
            content=result["content"],
            word_count=result["word_count"],
            ai_model=result["ai_model"],
            generation_time_ms=result["generation_time_ms"],
        )
        db.add(material)
        await db.commit()
        await db.refresh(material)
        return LessonMaterialResponse.model_validate(material)


@router.patch("/{lesson_id}/materials/{material_id}", response_model=LessonMaterialResponse)
async def update_material(
    lesson_id: UUID,
    material_id: UUID,
    data: MaterialUpdateRequest,
    user: CurrentUser,
    db: DbSession,
) -> LessonMaterialResponse:
    """Update material content."""
    result = await db.execute(
        select(Lesson).where(Lesson.id == lesson_id)
    )
    lesson = result.scalar_one_or_none()

    if not lesson:
        raise NotFoundException(message="Lesson not found")

    if lesson.user_id != user.id:
        raise ForbiddenException(message="Access denied")

    result = await db.execute(
        select(LessonMaterial).where(
            LessonMaterial.id == material_id,
            LessonMaterial.lesson_id == lesson_id,
        )
    )
    material = result.scalar_one_or_none()

    if not material:
        raise NotFoundException(message="Material not found")

    material.content = data.content
    material.word_count = len(data.content.split())

    await db.commit()
    await db.refresh(material)

    return LessonMaterialResponse.model_validate(material)
