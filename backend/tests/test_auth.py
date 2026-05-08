"""Authentication tests."""

import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_register_user(client: AsyncClient, user_data: dict):
    """Test user registration."""
    response = await client.post("/api/v1/auth/register", json=user_data)

    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


@pytest.mark.asyncio
async def test_register_duplicate_email(client: AsyncClient, user_data: dict):
    """Test registration with duplicate email."""
    # Register first user
    await client.post("/api/v1/auth/register", json=user_data)

    # Try to register with same email
    response = await client.post("/api/v1/auth/register", json=user_data)

    assert response.status_code == 422
    assert "already exists" in response.json()["message"]


@pytest.mark.asyncio
async def test_login_user(client: AsyncClient, user_data: dict):
    """Test user login."""
    # Register user first
    await client.post("/api/v1/auth/register", json=user_data)

    # Login
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": user_data["email"], "password": user_data["password"]},
    )

    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data


@pytest.mark.asyncio
async def test_login_invalid_credentials(client: AsyncClient, user_data: dict):
    """Test login with invalid credentials."""
    # Register user first
    await client.post("/api/v1/auth/register", json=user_data)

    # Try login with wrong password
    response = await client.post(
        "/api/v1/auth/login",
        json={"email": user_data["email"], "password": "WrongPassword123"},
    )

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_get_current_user(client: AsyncClient, user_data: dict):
    """Test getting current user profile."""
    # Register and get token
    register_response = await client.post("/api/v1/auth/register", json=user_data)
    token = register_response.json()["access_token"]

    # Get current user
    response = await client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["email"] == user_data["email"]
    assert data["full_name"] == user_data["full_name"]


@pytest.mark.asyncio
async def test_refresh_token(client: AsyncClient, user_data: dict):
    """Test token refresh."""
    # Register and get tokens
    register_response = await client.post("/api/v1/auth/register", json=user_data)
    refresh_token = register_response.json()["refresh_token"]

    # Refresh token
    response = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh_token},
    )

    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
