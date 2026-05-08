"""API dependencies."""

from collections.abc import AsyncGenerator
from typing import Annotated
from uuid import UUID

from fastapi import Depends, Header
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import UnauthorizedException
from app.core.security import verify_token
from app.database import get_db
from app.models.subscription import Subscription
from app.models.user import User


async def get_current_user(
    db: Annotated[AsyncSession, Depends(get_db)],
    authorization: str = Header(..., description="Bearer token"),
) -> User:
    """Get current authenticated user from JWT token."""
    if not authorization.startswith("Bearer "):
        raise UnauthorizedException(message="Invalid authorization header")

    token = authorization[7:]  # Remove "Bearer " prefix

    try:
        payload = verify_token(token, token_type="access")
        user_id = payload.get("sub")

        if not user_id:
            raise UnauthorizedException(message="Invalid token payload")

        result = await db.execute(
            select(User)
            .options(selectinload(User.subscription))
            .where(User.id == UUID(user_id))
        )
        user = result.scalar_one_or_none()

        if not user:
            raise UnauthorizedException(message="User not found")

        if not user.is_active:
            raise UnauthorizedException(message="User account is disabled")

        return user

    except UnauthorizedException:
        raise
    except Exception as e:
        raise UnauthorizedException(message=f"Authentication failed: {e}")


async def get_current_user_with_subscription(
    user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> tuple[User, Subscription]:
    """Get current user with subscription data."""
    result = await db.execute(
        select(Subscription).where(Subscription.user_id == user.id)
    )
    subscription = result.scalar_one_or_none()

    if not subscription:
        raise UnauthorizedException(message="No subscription found")

    return user, subscription


# Type aliases for cleaner dependency injection
CurrentUser = Annotated[User, Depends(get_current_user)]
CurrentUserWithSub = Annotated[
    tuple[User, Subscription],
    Depends(get_current_user_with_subscription),
]
DbSession = Annotated[AsyncSession, Depends(get_db)]
