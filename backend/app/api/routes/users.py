"""User routes."""

import json
from typing import Annotated

from fastapi import APIRouter, Depends, File, UploadFile

from app.api.deps import CurrentUser, DbSession
from app.schemas.common import MessageResponse
from app.schemas.user import UserPreferences, UserResponse, UserUpdate
from app.services.storage import StorageService

router = APIRouter(prefix="/users", tags=["Users"])


def get_storage_service() -> StorageService:
    """Get storage service instance."""
    return StorageService()


@router.get("/me", response_model=UserResponse)
async def get_profile(user: CurrentUser) -> UserResponse:
    """Get current user's profile."""
    return UserResponse.model_validate(user)


@router.patch("/me", response_model=UserResponse)
async def update_profile(
    data: UserUpdate,
    user: CurrentUser,
    db: DbSession,
) -> UserResponse:
    """Update current user's profile."""
    update_data = data.model_dump(exclude_unset=True)

    # Handle preferences as JSON
    if "preferences" in update_data and update_data["preferences"]:
        update_data["preferences"] = json.dumps(
            update_data["preferences"].model_dump()
            if isinstance(update_data["preferences"], UserPreferences)
            else update_data["preferences"]
        )

    for field, value in update_data.items():
        setattr(user, field, value)

    await db.commit()
    await db.refresh(user)

    return UserResponse.model_validate(user)


@router.post("/me/avatar", response_model=UserResponse)
async def upload_avatar(
    user: CurrentUser,
    db: DbSession,
    file: UploadFile = File(...),
    storage: Annotated[StorageService, Depends(get_storage_service)] = None,
) -> UserResponse:
    """Upload user avatar."""
    if not file.filename:
        raise ValueError("No filename provided")

    url = await storage.upload_avatar(
        file=file.file,
        filename=file.filename,
        user_id=str(user.id),
    )

    # Delete old avatar if exists
    if user.avatar_url:
        try:
            await storage.delete_file(user.avatar_url)
        except Exception:
            pass  # Ignore deletion errors

    user.avatar_url = url
    await db.commit()
    await db.refresh(user)

    return UserResponse.model_validate(user)


@router.delete("/me/avatar", response_model=MessageResponse)
async def delete_avatar(
    user: CurrentUser,
    db: DbSession,
    storage: Annotated[StorageService, Depends(get_storage_service)] = None,
) -> MessageResponse:
    """Delete user avatar."""
    if user.avatar_url:
        try:
            await storage.delete_file(user.avatar_url)
        except Exception:
            pass

        user.avatar_url = None
        await db.commit()

    return MessageResponse(message="Avatar deleted successfully")


@router.get("/me/preferences", response_model=UserPreferences)
async def get_preferences(user: CurrentUser) -> UserPreferences:
    """Get user preferences."""
    if user.preferences:
        return UserPreferences(**json.loads(user.preferences))
    return UserPreferences()


@router.put("/me/preferences", response_model=UserPreferences)
async def update_preferences(
    data: UserPreferences,
    user: CurrentUser,
    db: DbSession,
) -> UserPreferences:
    """Update user preferences."""
    user.preferences = json.dumps(data.model_dump())
    await db.commit()
    return data
