"""Pytest configuration and fixtures."""

import asyncio
from collections.abc import AsyncGenerator, Generator
from typing import Any

import pytest
import pytest_asyncio
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import NullPool

from app.config import settings
from app.database import Base, get_db
from app.main import app

# Test database URL
TEST_DATABASE_URL = str(settings.database_url).replace("/nota", "/nota_test")


@pytest.fixture(scope="session")
def event_loop() -> Generator[asyncio.AbstractEventLoop, None, None]:
    """Create event loop for the test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()


@pytest_asyncio.fixture(scope="session")
async def test_engine():
    """Create test database engine."""
    engine = create_async_engine(
        TEST_DATABASE_URL,
        poolclass=NullPool,
    )

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    yield engine

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)

    await engine.dispose()


@pytest_asyncio.fixture
async def db_session(test_engine) -> AsyncGenerator[AsyncSession, None]:
    """Create test database session."""
    async_session = sessionmaker(
        test_engine,
        class_=AsyncSession,
        expire_on_commit=False,
    )

    async with async_session() as session:
        yield session
        await session.rollback()


@pytest_asyncio.fixture
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    """Create test HTTP client."""

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(app=app, base_url="http://test") as client:
        yield client

    app.dependency_overrides.clear()


@pytest.fixture
def user_data() -> dict[str, Any]:
    """Sample user data for tests."""
    return {
        "email": "test@example.com",
        "password": "TestPassword123",
        "full_name": "Test User",
    }


@pytest.fixture
def student_data() -> dict[str, Any]:
    """Sample student data for tests."""
    return {
        "full_name": "Test Student",
        "grade_level": "grade_9",
        "subjects": ["Математика", "Физика"],
        "parent_name": "Test Parent",
        "parent_email": "parent@example.com",
    }


@pytest.fixture
def lesson_data() -> dict[str, Any]:
    """Sample lesson data for tests."""
    return {
        "title": "Квадратные уравнения",
        "subject": "Математика",
        "topic": "Решение квадратных уравнений через дискриминант",
        "lesson_date": "2024-01-15T10:00:00Z",
        "duration_minutes": 60,
        "input_type": "text",
        "input_text": "Сегодня мы изучили решение квадратных уравнений...",
    }
