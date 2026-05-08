"""Subscription schemas."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class SubscriptionResponse(BaseModel):
    """Subscription response schema."""

    id: UUID
    user_id: UUID
    plan: str
    status: str
    price_monthly: int
    currency: str
    current_period_start: datetime | None
    current_period_end: datetime | None
    trial_end: datetime | None
    canceled_at: datetime | None
    lessons_limit: int
    lessons_used: int
    storage_limit_mb: int
    storage_used_mb: int
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}

    @property
    def lessons_remaining(self) -> int:
        """Get remaining lessons."""
        return max(0, self.lessons_limit - self.lessons_used)

    @property
    def usage_percentage(self) -> float:
        """Get usage percentage."""
        if self.lessons_limit == 0:
            return 0.0
        return (self.lessons_used / self.lessons_limit) * 100


class SubscriptionUpdate(BaseModel):
    """Subscription update schema (for admin or webhooks)."""

    plan: str | None = None
    status: str | None = None
    lessons_limit: int | None = None
    storage_limit_mb: int | None = None
    current_period_start: datetime | None = None
    current_period_end: datetime | None = None
    trial_end: datetime | None = None


class UsageResponse(BaseModel):
    """Usage response schema."""

    lessons_used: int
    lessons_limit: int
    lessons_remaining: int
    storage_used_mb: int
    storage_limit_mb: int
    storage_remaining_mb: int
    usage_percentage: float
    current_period_start: datetime | None
    current_period_end: datetime | None


class PlanInfo(BaseModel):
    """Plan information schema."""

    name: str
    display_name: str
    price_monthly: int
    price_yearly: int
    currency: str
    lessons_limit: int
    storage_limit_mb: int
    features: list[str]
    is_popular: bool = False


class UpgradeRequest(BaseModel):
    """Plan upgrade request schema."""

    plan: str
    billing_cycle: str = "monthly"  # monthly or yearly


class CheckoutSessionResponse(BaseModel):
    """Checkout session response."""

    session_id: str
    checkout_url: str
