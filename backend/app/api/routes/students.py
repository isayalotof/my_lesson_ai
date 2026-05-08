"""Student routes."""

import json
from uuid import UUID

from fastapi import APIRouter, Query
from sqlalchemy import func, select

from app.api.deps import CurrentUser, DbSession
from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.student import Student
from app.schemas.common import MessageResponse
from app.schemas.student import (
    StudentCreate,
    StudentListResponse,
    StudentResponse,
    StudentUpdate,
)

router = APIRouter(prefix="/students", tags=["Students"])


@router.get("", response_model=StudentListResponse)
async def list_students(
    user: CurrentUser,
    db: DbSession,
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None),
    subject: str | None = Query(default=None),
) -> StudentListResponse:
    """List all students for current user."""
    query = select(Student).where(Student.user_id == user.id)

    # Apply search filter
    if search:
        query = query.where(
            Student.full_name.ilike(f"%{search}%")
            | Student.email.ilike(f"%{search}%")
        )

    # Apply subject filter
    if subject:
        query = query.where(Student.subjects.contains(subject))

    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Apply pagination
    query = query.order_by(Student.created_at.desc())
    query = query.offset((page - 1) * per_page).limit(per_page)

    result = await db.execute(query)
    students = result.scalars().all()

    # Convert subjects from JSON
    items = []
    for student in students:
        student_dict = {
            "id": student.id,
            "user_id": student.user_id,
            "full_name": student.full_name,
            "avatar_url": student.avatar_url,
            "grade_level": student.grade_level,
            "email": student.email,
            "phone": student.phone,
            "parent_name": student.parent_name,
            "parent_email": student.parent_email,
            "parent_phone": student.parent_phone,
            "subjects": json.loads(student.subjects) if student.subjects else None,
            "notes": student.notes,
            "total_lessons": student.total_lessons,
            "created_at": student.created_at,
            "updated_at": student.updated_at,
        }
        items.append(StudentResponse(**student_dict))

    pages = (total + per_page - 1) // per_page if per_page > 0 else 0

    return StudentListResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=pages,
    )


@router.post("", response_model=StudentResponse, status_code=201)
async def create_student(
    data: StudentCreate,
    user: CurrentUser,
    db: DbSession,
) -> StudentResponse:
    """Create a new student."""
    student = Student(
        user_id=user.id,
        full_name=data.full_name,
        grade_level=data.grade_level,
        email=data.email,
        phone=data.phone,
        parent_name=data.parent_name,
        parent_email=data.parent_email,
        parent_phone=data.parent_phone,
        subjects=json.dumps(data.subjects) if data.subjects else None,
        notes=data.notes,
    )
    db.add(student)
    await db.commit()
    await db.refresh(student)

    return StudentResponse(
        id=student.id,
        user_id=student.user_id,
        full_name=student.full_name,
        avatar_url=student.avatar_url,
        grade_level=student.grade_level,
        email=student.email,
        phone=student.phone,
        parent_name=student.parent_name,
        parent_email=student.parent_email,
        parent_phone=student.parent_phone,
        subjects=json.loads(student.subjects) if student.subjects else None,
        notes=student.notes,
        total_lessons=student.total_lessons,
        created_at=student.created_at,
        updated_at=student.updated_at,
    )


@router.get("/{student_id}", response_model=StudentResponse)
async def get_student(
    student_id: UUID,
    user: CurrentUser,
    db: DbSession,
) -> StudentResponse:
    """Get a specific student."""
    result = await db.execute(
        select(Student).where(Student.id == student_id)
    )
    student = result.scalar_one_or_none()

    if not student:
        raise NotFoundException(message="Student not found")

    if student.user_id != user.id:
        raise ForbiddenException(message="Access denied")

    return StudentResponse(
        id=student.id,
        user_id=student.user_id,
        full_name=student.full_name,
        avatar_url=student.avatar_url,
        grade_level=student.grade_level,
        email=student.email,
        phone=student.phone,
        parent_name=student.parent_name,
        parent_email=student.parent_email,
        parent_phone=student.parent_phone,
        subjects=json.loads(student.subjects) if student.subjects else None,
        notes=student.notes,
        total_lessons=student.total_lessons,
        created_at=student.created_at,
        updated_at=student.updated_at,
    )


@router.patch("/{student_id}", response_model=StudentResponse)
async def update_student(
    student_id: UUID,
    data: StudentUpdate,
    user: CurrentUser,
    db: DbSession,
) -> StudentResponse:
    """Update a student."""
    result = await db.execute(
        select(Student).where(Student.id == student_id)
    )
    student = result.scalar_one_or_none()

    if not student:
        raise NotFoundException(message="Student not found")

    if student.user_id != user.id:
        raise ForbiddenException(message="Access denied")

    update_data = data.model_dump(exclude_unset=True)

    # Handle subjects as JSON
    if "subjects" in update_data:
        update_data["subjects"] = (
            json.dumps(update_data["subjects"]) if update_data["subjects"] else None
        )

    for field, value in update_data.items():
        setattr(student, field, value)

    await db.commit()
    await db.refresh(student)

    return StudentResponse(
        id=student.id,
        user_id=student.user_id,
        full_name=student.full_name,
        avatar_url=student.avatar_url,
        grade_level=student.grade_level,
        email=student.email,
        phone=student.phone,
        parent_name=student.parent_name,
        parent_email=student.parent_email,
        parent_phone=student.parent_phone,
        subjects=json.loads(student.subjects) if student.subjects else None,
        notes=student.notes,
        total_lessons=student.total_lessons,
        created_at=student.created_at,
        updated_at=student.updated_at,
    )


@router.delete("/{student_id}", response_model=MessageResponse)
async def delete_student(
    student_id: UUID,
    user: CurrentUser,
    db: DbSession,
) -> MessageResponse:
    """Delete a student and all associated lessons."""
    result = await db.execute(
        select(Student).where(Student.id == student_id)
    )
    student = result.scalar_one_or_none()

    if not student:
        raise NotFoundException(message="Student not found")

    if student.user_id != user.id:
        raise ForbiddenException(message="Access denied")

    await db.delete(student)
    await db.commit()

    return MessageResponse(message="Student deleted successfully")
