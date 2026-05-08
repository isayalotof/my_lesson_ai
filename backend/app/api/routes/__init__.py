"""API routes."""

from app.api.routes.auth import router as auth_router
from app.api.routes.users import router as users_router
from app.api.routes.students import router as students_router
from app.api.routes.lessons import router as lessons_router
from app.api.routes.templates import router as templates_router
from app.api.routes.analytics import router as analytics_router
from app.api.routes.subscriptions import router as subscriptions_router

__all__ = [
    "auth_router",
    "users_router",
    "students_router",
    "lessons_router",
    "templates_router",
    "analytics_router",
    "subscriptions_router",
]
