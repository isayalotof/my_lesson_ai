"""Analytics routes."""

from datetime import datetime, timedelta, timezone
from uuid import UUID

from fastapi import APIRouter, Query
from pydantic import BaseModel
from sqlalchemy import func, select

from app.api.deps import CurrentUser, DbSession
from app.models.lesson import Lesson, ProcessingStatus
from app.models.student import Student

router = APIRouter(prefix="/analytics", tags=["Analytics"])


class DashboardStats(BaseModel):
    """Dashboard statistics."""

    total_students: int
    total_lessons: int
    lessons_this_month: int
    lessons_this_week: int
    processing_lessons: int
    completed_lessons: int
    failed_lessons: int
    subjects: list[dict]
    recent_activity: list[dict]


class LessonsByPeriod(BaseModel):
    """Lessons grouped by period."""

    period: str
    count: int


class SubjectStats(BaseModel):
    """Statistics by subject."""

    subject: str
    lesson_count: int
    student_count: int


class StudentProgress(BaseModel):
    """Student progress statistics."""

    student_id: UUID
    student_name: str
    total_lessons: int
    subjects: list[str]
    last_lesson_date: datetime | None


@router.get("/dashboard", response_model=DashboardStats)
async def get_dashboard_stats(
    user: CurrentUser,
    db: DbSession,
) -> DashboardStats:
    """Get dashboard statistics."""
    now = datetime.now(timezone.utc)
    start_of_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    start_of_week = now - timedelta(days=now.weekday())
    start_of_week = start_of_week.replace(hour=0, minute=0, second=0, microsecond=0)

    # Total students
    total_students = (
        await db.execute(
            select(func.count()).where(Student.user_id == user.id)
        )
    ).scalar() or 0

    # Total lessons
    total_lessons = (
        await db.execute(
            select(func.count()).where(Lesson.user_id == user.id)
        )
    ).scalar() or 0

    # Lessons this month
    lessons_this_month = (
        await db.execute(
            select(func.count()).where(
                Lesson.user_id == user.id,
                Lesson.created_at >= start_of_month,
            )
        )
    ).scalar() or 0

    # Lessons this week
    lessons_this_week = (
        await db.execute(
            select(func.count()).where(
                Lesson.user_id == user.id,
                Lesson.created_at >= start_of_week,
            )
        )
    ).scalar() or 0

    # Processing status counts
    processing_lessons = (
        await db.execute(
            select(func.count()).where(
                Lesson.user_id == user.id,
                Lesson.status == ProcessingStatus.PROCESSING.value,
            )
        )
    ).scalar() or 0

    completed_lessons = (
        await db.execute(
            select(func.count()).where(
                Lesson.user_id == user.id,
                Lesson.status == ProcessingStatus.COMPLETED.value,
            )
        )
    ).scalar() or 0

    failed_lessons = (
        await db.execute(
            select(func.count()).where(
                Lesson.user_id == user.id,
                Lesson.status == ProcessingStatus.FAILED.value,
            )
        )
    ).scalar() or 0

    # Lessons by subject
    subject_query = (
        select(Lesson.subject, func.count().label("count"))
        .where(Lesson.user_id == user.id)
        .group_by(Lesson.subject)
        .order_by(func.count().desc())
        .limit(10)
    )
    subjects_result = await db.execute(subject_query)
    subjects = [
        {"subject": row.subject, "count": row.count}
        for row in subjects_result
    ]

    # Recent activity (last 10 lessons)
    recent_query = (
        select(Lesson)
        .where(Lesson.user_id == user.id)
        .order_by(Lesson.created_at.desc())
        .limit(10)
    )
    recent_result = await db.execute(recent_query)
    recent_lessons = recent_result.scalars().all()
    recent_activity = [
        {
            "id": str(lesson.id),
            "title": lesson.title,
            "subject": lesson.subject,
            "status": lesson.status,
            "created_at": lesson.created_at.isoformat(),
        }
        for lesson in recent_lessons
    ]

    return DashboardStats(
        total_students=total_students,
        total_lessons=total_lessons,
        lessons_this_month=lessons_this_month,
        lessons_this_week=lessons_this_week,
        processing_lessons=processing_lessons,
        completed_lessons=completed_lessons,
        failed_lessons=failed_lessons,
        subjects=subjects,
        recent_activity=recent_activity,
    )


@router.get("/lessons-by-period", response_model=list[LessonsByPeriod])
async def get_lessons_by_period(
    user: CurrentUser,
    db: DbSession,
    period: str = Query(default="week", pattern="^(day|week|month)$"),
    count: int = Query(default=7, ge=1, le=365),
) -> list[LessonsByPeriod]:
    """Get lessons grouped by time period."""
    now = datetime.now(timezone.utc)
    results = []

    if period == "day":
        for i in range(count):
            day = now - timedelta(days=i)
            start = day.replace(hour=0, minute=0, second=0, microsecond=0)
            end = start + timedelta(days=1)

            count_result = await db.execute(
                select(func.count()).where(
                    Lesson.user_id == user.id,
                    Lesson.created_at >= start,
                    Lesson.created_at < end,
                )
            )
            lesson_count = count_result.scalar() or 0

            results.append(
                LessonsByPeriod(
                    period=start.strftime("%Y-%m-%d"),
                    count=lesson_count,
                )
            )

    elif period == "week":
        for i in range(count):
            week_start = now - timedelta(weeks=i, days=now.weekday())
            week_start = week_start.replace(hour=0, minute=0, second=0, microsecond=0)
            week_end = week_start + timedelta(weeks=1)

            count_result = await db.execute(
                select(func.count()).where(
                    Lesson.user_id == user.id,
                    Lesson.created_at >= week_start,
                    Lesson.created_at < week_end,
                )
            )
            lesson_count = count_result.scalar() or 0

            results.append(
                LessonsByPeriod(
                    period=f"Week of {week_start.strftime('%Y-%m-%d')}",
                    count=lesson_count,
                )
            )

    elif period == "month":
        for i in range(count):
            month = now.month - i
            year = now.year
            while month <= 0:
                month += 12
                year -= 1

            month_start = datetime(year, month, 1, tzinfo=timezone.utc)
            if month == 12:
                month_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
            else:
                month_end = datetime(year, month + 1, 1, tzinfo=timezone.utc)

            count_result = await db.execute(
                select(func.count()).where(
                    Lesson.user_id == user.id,
                    Lesson.created_at >= month_start,
                    Lesson.created_at < month_end,
                )
            )
            lesson_count = count_result.scalar() or 0

            results.append(
                LessonsByPeriod(
                    period=month_start.strftime("%Y-%m"),
                    count=lesson_count,
                )
            )

    return results


@router.get("/subjects", response_model=list[SubjectStats])
async def get_subject_stats(
    user: CurrentUser,
    db: DbSession,
) -> list[SubjectStats]:
    """Get statistics by subject."""
    query = (
        select(
            Lesson.subject,
            func.count(Lesson.id).label("lesson_count"),
            func.count(func.distinct(Lesson.student_id)).label("student_count"),
        )
        .where(Lesson.user_id == user.id)
        .group_by(Lesson.subject)
        .order_by(func.count(Lesson.id).desc())
    )

    result = await db.execute(query)
    return [
        SubjectStats(
            subject=row.subject,
            lesson_count=row.lesson_count,
            student_count=row.student_count,
        )
        for row in result
    ]


@router.get("/students-progress", response_model=list[StudentProgress])
async def get_students_progress(
    user: CurrentUser,
    db: DbSession,
    limit: int = Query(default=10, ge=1, le=100),
) -> list[StudentProgress]:
    """Get progress for all students."""
    query = (
        select(Student)
        .where(Student.user_id == user.id)
        .order_by(Student.total_lessons.desc())
        .limit(limit)
    )

    result = await db.execute(query)
    students = result.scalars().all()

    progress_list = []
    for student in students:
        # Get last lesson
        last_lesson_query = (
            select(Lesson.lesson_date)
            .where(Lesson.student_id == student.id)
            .order_by(Lesson.lesson_date.desc())
            .limit(1)
        )
        last_lesson_result = await db.execute(last_lesson_query)
        last_lesson_date = last_lesson_result.scalar_one_or_none()

        # Get subjects
        subjects_query = (
            select(func.distinct(Lesson.subject))
            .where(Lesson.student_id == student.id)
        )
        subjects_result = await db.execute(subjects_query)
        subjects = [row[0] for row in subjects_result]

        progress_list.append(
            StudentProgress(
                student_id=student.id,
                student_name=student.full_name,
                total_lessons=student.total_lessons,
                subjects=subjects,
                last_lesson_date=last_lesson_date,
            )
        )

    return progress_list
