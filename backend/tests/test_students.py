"""Student API tests."""

import pytest
from httpx import AsyncClient


async def get_auth_token(client: AsyncClient, user_data: dict) -> str:
    """Helper to get auth token."""
    response = await client.post("/api/v1/auth/register", json=user_data)
    return response.json()["access_token"]


@pytest.mark.asyncio
async def test_create_student(
    client: AsyncClient,
    user_data: dict,
    student_data: dict,
):
    """Test creating a student."""
    token = await get_auth_token(client, user_data)

    response = await client.post(
        "/api/v1/students",
        json=student_data,
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201
    data = response.json()
    assert data["full_name"] == student_data["full_name"]
    assert data["grade_level"] == student_data["grade_level"]
    assert "id" in data


@pytest.mark.asyncio
async def test_list_students(
    client: AsyncClient,
    user_data: dict,
    student_data: dict,
):
    """Test listing students."""
    token = await get_auth_token(client, user_data)

    # Create a student
    await client.post(
        "/api/v1/students",
        json=student_data,
        headers={"Authorization": f"Bearer {token}"},
    )

    # List students
    response = await client.get(
        "/api/v1/students",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 1
    assert len(data["items"]) == 1


@pytest.mark.asyncio
async def test_get_student(
    client: AsyncClient,
    user_data: dict,
    student_data: dict,
):
    """Test getting a specific student."""
    token = await get_auth_token(client, user_data)

    # Create a student
    create_response = await client.post(
        "/api/v1/students",
        json=student_data,
        headers={"Authorization": f"Bearer {token}"},
    )
    student_id = create_response.json()["id"]

    # Get student
    response = await client.get(
        f"/api/v1/students/{student_id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == student_id
    assert data["full_name"] == student_data["full_name"]


@pytest.mark.asyncio
async def test_update_student(
    client: AsyncClient,
    user_data: dict,
    student_data: dict,
):
    """Test updating a student."""
    token = await get_auth_token(client, user_data)

    # Create a student
    create_response = await client.post(
        "/api/v1/students",
        json=student_data,
        headers={"Authorization": f"Bearer {token}"},
    )
    student_id = create_response.json()["id"]

    # Update student
    update_data = {"full_name": "Updated Name", "grade_level": "grade_10"}
    response = await client.patch(
        f"/api/v1/students/{student_id}",
        json=update_data,
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    data = response.json()
    assert data["full_name"] == "Updated Name"
    assert data["grade_level"] == "grade_10"


@pytest.mark.asyncio
async def test_delete_student(
    client: AsyncClient,
    user_data: dict,
    student_data: dict,
):
    """Test deleting a student."""
    token = await get_auth_token(client, user_data)

    # Create a student
    create_response = await client.post(
        "/api/v1/students",
        json=student_data,
        headers={"Authorization": f"Bearer {token}"},
    )
    student_id = create_response.json()["id"]

    # Delete student
    response = await client.delete(
        f"/api/v1/students/{student_id}",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200

    # Verify deletion
    get_response = await client.get(
        f"/api/v1/students/{student_id}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert get_response.status_code == 404
