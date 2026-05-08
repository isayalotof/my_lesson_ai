"""File storage service."""

import os
import uuid
from pathlib import Path
from typing import BinaryIO

import aiofiles
import boto3
from botocore.config import Config

from app.config import settings
from app.core.exceptions import ValidationException


class StorageService:
    """File storage service supporting local and S3 storage."""

    def __init__(self) -> None:
        self.storage_type = settings.storage_type
        self.local_path = Path(settings.local_storage_path)

        if self.storage_type == "s3":
            self.s3_client = boto3.client(
                "s3",
                region_name=settings.s3_region,
                aws_access_key_id=settings.s3_access_key,
                aws_secret_access_key=settings.s3_secret_key,
                endpoint_url=settings.s3_endpoint_url,
                config=Config(signature_version="s3v4"),
            )
            self.bucket = settings.s3_bucket

    def _validate_file_extension(
        self,
        filename: str,
        allowed_extensions: list[str],
    ) -> None:
        """Validate file extension."""
        ext = Path(filename).suffix.lower()
        if ext not in allowed_extensions:
            raise ValidationException(
                message=f"File type not allowed. Allowed: {', '.join(allowed_extensions)}",
                details={"extension": ext},
            )

    def _generate_unique_filename(self, original_filename: str) -> str:
        """Generate a unique filename while preserving extension."""
        ext = Path(original_filename).suffix
        return f"{uuid.uuid4()}{ext}"

    async def upload_audio(
        self,
        file: BinaryIO,
        filename: str,
        user_id: str,
    ) -> str:
        """Upload audio file."""
        self._validate_file_extension(filename, settings.allowed_audio_extensions)
        unique_name = self._generate_unique_filename(filename)
        key = f"audio/{user_id}/{unique_name}"
        return await self._upload_file(file, key)

    async def upload_video(
        self,
        file: BinaryIO,
        filename: str,
        user_id: str,
    ) -> str:
        """Upload video file."""
        self._validate_file_extension(filename, settings.allowed_video_extensions)
        unique_name = self._generate_unique_filename(filename)
        key = f"video/{user_id}/{unique_name}"
        return await self._upload_file(file, key)

    async def upload_avatar(
        self,
        file: BinaryIO,
        filename: str,
        user_id: str,
    ) -> str:
        """Upload avatar image."""
        allowed = [".jpg", ".jpeg", ".png", ".webp"]
        self._validate_file_extension(filename, allowed)
        unique_name = self._generate_unique_filename(filename)
        key = f"avatars/{user_id}/{unique_name}"
        return await self._upload_file(file, key)

    async def _upload_file(self, file: BinaryIO, key: str) -> str:
        """Upload file to storage."""
        if self.storage_type == "local":
            return await self._upload_local(file, key)
        else:
            return await self._upload_s3(file, key)

    async def _upload_local(self, file: BinaryIO, key: str) -> str:
        """Upload file to local storage."""
        file_path = self.local_path / key
        file_path.parent.mkdir(parents=True, exist_ok=True)

        content = file.read()
        async with aiofiles.open(file_path, "wb") as f:
            await f.write(content)

        return f"/uploads/{key}"

    async def _upload_s3(self, file: BinaryIO, key: str) -> str:
        """Upload file to S3."""
        self.s3_client.upload_fileobj(file, self.bucket, key)
        return f"https://{self.bucket}.s3.{settings.s3_region}.amazonaws.com/{key}"

    async def delete_file(self, url: str) -> None:
        """Delete file from storage."""
        if self.storage_type == "local":
            # Extract key from local URL
            if url.startswith("/uploads/"):
                key = url[9:]  # Remove "/uploads/" prefix
                file_path = self.local_path / key
                if file_path.exists():
                    os.remove(file_path)
        else:
            # Extract key from S3 URL
            key = url.split(f"{self.bucket}.s3.{settings.s3_region}.amazonaws.com/")[1]
            self.s3_client.delete_object(Bucket=self.bucket, Key=key)

    def get_file_size_mb(self, file: BinaryIO) -> float:
        """Get file size in MB."""
        file.seek(0, 2)  # Seek to end
        size = file.tell()
        file.seek(0)  # Reset to beginning
        return size / (1024 * 1024)

    async def download_file(self, url: str) -> bytes:
        """Download file from storage."""
        if self.storage_type == "local":
            return await self._download_local(url)
        else:
            return await self._download_s3(url)

    async def _download_local(self, url: str) -> bytes:
        """Download file from local storage."""
        if url.startswith("/uploads/"):
            key = url[9:]  # Remove "/uploads/" prefix
            file_path = self.local_path / key
            if file_path.exists():
                async with aiofiles.open(file_path, "rb") as f:
                    return await f.read()
        raise FileNotFoundError(f"File not found: {url}")

    async def _download_s3(self, url: str) -> bytes:
        """Download file from S3."""
        import io
        key = url.split(f"{self.bucket}.s3.{settings.s3_region}.amazonaws.com/")[1]
        response = self.s3_client.get_object(Bucket=self.bucket, Key=key)
        return response["Body"].read()
