"""Subscription routes."""

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter
from sqlalchemy import select

from app.api.deps import CurrentUser, DbSession
from app.config import settings
from app.core.exceptions import NotFoundException, ValidationException
from app.models.subscription import PlanType, Subscription, SubscriptionStatus
from app.schemas.common import MessageResponse
from app.schemas.subscription import (
    PlanInfo,
    SubscriptionResponse,
    UpgradeRequest,
    UsageResponse,
)

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])

# Plan definitions
PLANS: dict[str, PlanInfo] = {
    "free": PlanInfo(
        name="free",
        display_name="Бесплатный",
        price_monthly=0,
        price_yearly=0,
        currency="RUB",
        lessons_limit=5,
        storage_limit_mb=100,
        features=[
            "5 уроков в месяц",
            "Базовые конспекты",
            "100 МБ хранилища",
        ],
    ),
    "basic": PlanInfo(
        name="basic",
        display_name="Базовый",
        price_monthly=990,
        price_yearly=9900,
        currency="RUB",
        lessons_limit=50,
        storage_limit_mb=1000,
        features=[
            "50 уроков в месяц",
            "Все типы материалов",
            "1 ГБ хранилища",
            "Приоритетная обработка",
        ],
        is_popular=True,
    ),
    "pro": PlanInfo(
        name="pro",
        display_name="Профессиональный",
        price_monthly=2490,
        price_yearly=24900,
        currency="RUB",
        lessons_limit=200,
        storage_limit_mb=10000,
        features=[
            "200 уроков в месяц",
            "Все типы материалов",
            "10 ГБ хранилища",
            "Приоритетная обработка",
            "API доступ",
            "Приоритетная поддержка",
        ],
    ),
}


@router.get("/current", response_model=SubscriptionResponse)
async def get_current_subscription(
    user: CurrentUser,
    db: DbSession,
) -> SubscriptionResponse:
    """Get current user's subscription."""
    result = await db.execute(
        select(Subscription).where(Subscription.user_id == user.id)
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        raise NotFoundException(message="Subscription not found")

    return SubscriptionResponse.model_validate(subscription)


@router.get("/usage", response_model=UsageResponse)
async def get_usage(
    user: CurrentUser,
    db: DbSession,
) -> UsageResponse:
    """Get current usage statistics."""
    result = await db.execute(
        select(Subscription).where(Subscription.user_id == user.id)
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        raise NotFoundException(message="Subscription not found")

    return UsageResponse(
        lessons_used=subscription.lessons_used,
        lessons_limit=subscription.lessons_limit,
        lessons_remaining=max(0, subscription.lessons_limit - subscription.lessons_used),
        storage_used_mb=subscription.storage_used_mb,
        storage_limit_mb=subscription.storage_limit_mb,
        storage_remaining_mb=max(
            0, subscription.storage_limit_mb - subscription.storage_used_mb
        ),
        usage_percentage=(
            (subscription.lessons_used / subscription.lessons_limit * 100)
            if subscription.lessons_limit > 0
            else 0.0
        ),
        current_period_start=subscription.current_period_start,
        current_period_end=subscription.current_period_end,
    )


@router.get("/plans", response_model=list[PlanInfo])
async def get_available_plans() -> list[PlanInfo]:
    """Get all available subscription plans."""
    return list(PLANS.values())


@router.get("/plans/{plan_name}", response_model=PlanInfo)
async def get_plan(plan_name: str) -> PlanInfo:
    """Get specific plan details."""
    if plan_name not in PLANS:
        raise NotFoundException(message="Plan not found")
    return PLANS[plan_name]


@router.post("/upgrade", response_model=SubscriptionResponse)
async def upgrade_subscription(
    data: UpgradeRequest,
    user: CurrentUser,
    db: DbSession,
) -> SubscriptionResponse:
    """
    Upgrade or change subscription plan.

    Note: In production, this would integrate with a payment provider.
    This is a simplified version for demonstration.
    """
    if data.plan not in PLANS:
        raise ValidationException(
            message="Invalid plan",
            details={"valid_plans": list(PLANS.keys())},
        )

    result = await db.execute(
        select(Subscription).where(Subscription.user_id == user.id)
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        raise NotFoundException(message="Subscription not found")

    plan = PLANS[data.plan]

    # Determine price based on billing cycle
    price = plan.price_yearly if data.billing_cycle == "yearly" else plan.price_monthly

    # Update subscription
    now = datetime.now(timezone.utc)
    subscription.plan = data.plan
    subscription.status = SubscriptionStatus.ACTIVE.value
    subscription.price_monthly = price
    subscription.lessons_limit = plan.lessons_limit
    subscription.storage_limit_mb = plan.storage_limit_mb
    subscription.current_period_start = now

    if data.billing_cycle == "yearly":
        subscription.current_period_end = now + timedelta(days=365)
    else:
        subscription.current_period_end = now + timedelta(days=30)

    await db.commit()
    await db.refresh(subscription)

    return SubscriptionResponse.model_validate(subscription)


@router.post("/cancel", response_model=MessageResponse)
async def cancel_subscription(
    user: CurrentUser,
    db: DbSession,
) -> MessageResponse:
    """Cancel current subscription (will remain active until period end)."""
    result = await db.execute(
        select(Subscription).where(Subscription.user_id == user.id)
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        raise NotFoundException(message="Subscription not found")

    if subscription.plan == PlanType.FREE.value:
        raise ValidationException(message="Cannot cancel free plan")

    subscription.status = SubscriptionStatus.CANCELED.value
    subscription.canceled_at = datetime.now(timezone.utc)

    await db.commit()

    return MessageResponse(
        message="Subscription canceled. Access will continue until the end of the billing period.",
        data={
            "period_end": subscription.current_period_end.isoformat()
            if subscription.current_period_end
            else None
        },
    )


@router.post("/reactivate", response_model=SubscriptionResponse)
async def reactivate_subscription(
    user: CurrentUser,
    db: DbSession,
) -> SubscriptionResponse:
    """Reactivate a canceled subscription."""
    result = await db.execute(
        select(Subscription).where(Subscription.user_id == user.id)
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        raise NotFoundException(message="Subscription not found")

    if subscription.status != SubscriptionStatus.CANCELED.value:
        raise ValidationException(message="Subscription is not canceled")

    subscription.status = SubscriptionStatus.ACTIVE.value
    subscription.canceled_at = None

    await db.commit()
    await db.refresh(subscription)

    return SubscriptionResponse.model_validate(subscription)


@router.post("/reset-usage", response_model=MessageResponse)
async def reset_monthly_usage(
    user: CurrentUser,
    db: DbSession,
) -> MessageResponse:
    """
    Reset monthly usage (admin/testing only).

    In production, this would be a scheduled job that runs monthly.
    """
    result = await db.execute(
        select(Subscription).where(Subscription.user_id == user.id)
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        raise NotFoundException(message="Subscription not found")

    subscription.lessons_used = 0
    now = datetime.now(timezone.utc)
    subscription.current_period_start = now
    subscription.current_period_end = now + timedelta(days=30)

    await db.commit()

    return MessageResponse(message="Usage reset successfully")
