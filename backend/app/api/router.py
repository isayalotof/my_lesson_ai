"""Main API router."""

from fastapi import APIRouter

from app.api.routes import (
    analytics_router,
    auth_router,
    lessons_router,
    students_router,
    subscriptions_router,
    templates_router,
    users_router,
)

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(students_router)
api_router.include_router(lessons_router)
api_router.include_router(templates_router)
api_router.include_router(analytics_router)
api_router.include_router(subscriptions_router)
