"""Authentication service."""

from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    NotFoundException,
    UnauthorizedException,
    ValidationException,
)
from app.core.security import (
    create_token_pair,
    get_password_hash,
    verify_password,
    verify_token,
)
from app.models.subscription import PlanType, Subscription, SubscriptionStatus
from app.models.user import User
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse


class AuthService:
    """Authentication service."""

    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def register(self, data: RegisterRequest) -> tuple[User, TokenResponse]:
        """Register a new user."""
        # Check if user already exists
        existing = await self.db.execute(
            select(User).where(User.email == data.email)
        )
        if existing.scalar_one_or_none():
            raise ValidationException(
                message="User with this email already exists",
                details={"field": "email"},
            )

        # Create user
        user = User(
            email=data.email,
            hashed_password=get_password_hash(data.password),
            full_name=data.full_name,
            phone=data.phone,
        )
        self.db.add(user)
        await self.db.flush()

        # Create free subscription
        subscription = Subscription(
            user_id=user.id,
            plan=PlanType.FREE.value,
            status=SubscriptionStatus.ACTIVE.value,
            lessons_limit=5,
            storage_limit_mb=100,
        )
        self.db.add(subscription)
        await self.db.commit()
        await self.db.refresh(user)

        # Create tokens
        tokens = create_token_pair(str(user.id))
        return user, TokenResponse(**tokens)

    async def login(self, data: LoginRequest) -> tuple[User, TokenResponse]:
        """Authenticate user and return tokens."""
        # Find user
        result = await self.db.execute(
            select(User).where(User.email == data.email)
        )
        user = result.scalar_one_or_none()

        if not user or not verify_password(data.password, user.hashed_password):
            raise UnauthorizedException(message="Invalid email or password")

        if not user.is_active:
            raise UnauthorizedException(message="Account is disabled")

        # Update last login
        user.last_login_at = datetime.now(timezone.utc)
        await self.db.commit()
        await self.db.refresh(user)

        # Create tokens
        tokens = create_token_pair(str(user.id))
        return user, TokenResponse(**tokens)

    async def refresh_tokens(self, refresh_token: str) -> TokenResponse:
        """Refresh access token using refresh token."""
        payload = verify_token(refresh_token, token_type="refresh")
        user_id = payload.get("sub")

        if not user_id:
            raise UnauthorizedException(message="Invalid refresh token")

        # Verify user exists and is active
        result = await self.db.execute(
            select(User).where(User.id == UUID(user_id))
        )
        user = result.scalar_one_or_none()

        if not user or not user.is_active:
            raise UnauthorizedException(message="User not found or inactive")

        # Create new token pair
        tokens = create_token_pair(str(user.id))
        return TokenResponse(**tokens)

    async def get_user_by_id(self, user_id: UUID) -> User:
        """Get user by ID."""
        result = await self.db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user:
            raise NotFoundException(message="User not found")

        return user

    async def get_user_by_email(self, email: str) -> User | None:
        """Get user by email."""
        result = await self.db.execute(select(User).where(User.email == email))
        return result.scalar_one_or_none()

    async def change_password(
        self,
        user: User,
        current_password: str,
        new_password: str,
    ) -> None:
        """Change user password."""
        if not verify_password(current_password, user.hashed_password):
            raise ValidationException(
                message="Current password is incorrect",
                details={"field": "current_password"},
            )

        user.hashed_password = get_password_hash(new_password)
        await self.db.commit()
