"""Template routes."""

from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Query
from sqlalchemy import func, select

from app.api.deps import CurrentUser, DbSession
from app.core.exceptions import ForbiddenException, NotFoundException
from app.models.template import Template
from app.schemas.common import MessageResponse, PaginatedResponse
from app.schemas.template import (
    TemplateCreate,
    TemplateResponse,
    TemplateUpdate,
)

router = APIRouter(prefix="/templates", tags=["Templates"])


@router.get("", response_model=PaginatedResponse[TemplateResponse])
async def list_templates(
    user: CurrentUser,
    db: DbSession,
    page: int = Query(default=1, ge=1),
    per_page: int = Query(default=20, ge=1, le=100),
    search: str | None = Query(default=None),
    subject: str | None = Query(default=None),
) -> PaginatedResponse[TemplateResponse]:
    """List all templates for current user."""
    query = select(Template).where(Template.user_id == user.id)

    # Apply search filter
    if search:
        query = query.where(
            Template.name.ilike(f"%{search}%")
            | Template.description.ilike(f"%{search}%")
        )

    # Apply subject filter
    if subject:
        query = query.where(Template.subject == subject)

    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total = (await db.execute(count_query)).scalar() or 0

    # Apply pagination and ordering
    query = query.order_by(Template.use_count.desc(), Template.created_at.desc())
    query = query.offset((page - 1) * per_page).limit(per_page)

    result = await db.execute(query)
    templates = result.scalars().all()

    items = [TemplateResponse.model_validate(t) for t in templates]
    pages = (total + per_page - 1) // per_page if per_page > 0 else 0

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        pages=pages,
    )


@router.post("", response_model=TemplateResponse, status_code=201)
async def create_template(
    data: TemplateCreate,
    user: CurrentUser,
    db: DbSession,
) -> TemplateResponse:
    """Create a new template."""
    template = Template(
        user_id=user.id,
        name=data.name,
        description=data.description,
        subject=data.subject,
        default_topic=data.default_topic,
        default_duration_minutes=data.default_duration_minutes,
        notes_template=data.notes_template,
        homework_template=data.homework_template,
        tags=data.tags,
        use_count=0,
    )

    db.add(template)
    await db.commit()
    await db.refresh(template)

    return TemplateResponse.model_validate(template)


@router.get("/{template_id}", response_model=TemplateResponse)
async def get_template(
    template_id: UUID,
    user: CurrentUser,
    db: DbSession,
) -> TemplateResponse:
    """Get a specific template by ID."""
    query = select(Template).where(
        Template.id == template_id,
        Template.user_id == user.id,
    )

    result = await db.execute(query)
    template = result.scalar_one_or_none()

    if not template:
        raise NotFoundException("Шаблон не найден")

    return TemplateResponse.model_validate(template)


@router.patch("/{template_id}", response_model=TemplateResponse)
async def update_template(
    template_id: UUID,
    data: TemplateUpdate,
    user: CurrentUser,
    db: DbSession,
) -> TemplateResponse:
    """Update a template."""
    query = select(Template).where(
        Template.id == template_id,
        Template.user_id == user.id,
    )

    result = await db.execute(query)
    template = result.scalar_one_or_none()

    if not template:
        raise NotFoundException("Шаблон не найден")

    # Update fields
    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(template, field, value)

    await db.commit()
    await db.refresh(template)

    return TemplateResponse.model_validate(template)


@router.delete("/{template_id}", response_model=MessageResponse)
async def delete_template(
    template_id: UUID,
    user: CurrentUser,
    db: DbSession,
) -> MessageResponse:
    """Delete a template."""
    query = select(Template).where(
        Template.id == template_id,
        Template.user_id == user.id,
    )

    result = await db.execute(query)
    template = result.scalar_one_or_none()

    if not template:
        raise NotFoundException("Шаблон не найден")

    await db.delete(template)
    await db.commit()

    return MessageResponse(
        message="Шаблон успешно удален",
        success=True,
    )


@router.post("/{template_id}/use", response_model=TemplateResponse)
async def use_template(
    template_id: UUID,
    user: CurrentUser,
    db: DbSession,
) -> TemplateResponse:
    """Mark template as used (increments use count)."""
    query = select(Template).where(
        Template.id == template_id,
        Template.user_id == user.id,
    )

    result = await db.execute(query)
    template = result.scalar_one_or_none()

    if not template:
        raise NotFoundException("Шаблон не найден")

    # Increment use count and update last used timestamp
    template.use_count += 1
    template.last_used_at = datetime.utcnow()

    await db.commit()
    await db.refresh(template)

    return TemplateResponse.model_validate(template)
