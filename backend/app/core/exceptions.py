"""Custom exceptions for the application."""

from typing import Any


class NotaException(Exception):
    """Base exception for Nota application."""

    def __init__(
        self,
        message: str = "An error occurred",
        status_code: int = 500,
        details: dict[str, Any] | None = None,
    ) -> None:
        self.message = message
        self.status_code = status_code
        self.details = details or {}
        super().__init__(self.message)


class NotFoundException(NotaException):
    """Resource not found exception."""

    def __init__(
        self,
        message: str = "Resource not found",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message=message, status_code=404, details=details)


class ForbiddenException(NotaException):
    """Access forbidden exception."""

    def __init__(
        self,
        message: str = "Access forbidden",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message=message, status_code=403, details=details)


class UnauthorizedException(NotaException):
    """Unauthorized access exception."""

    def __init__(
        self,
        message: str = "Unauthorized",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message=message, status_code=401, details=details)


class ValidationException(NotaException):
    """Validation error exception."""

    def __init__(
        self,
        message: str = "Validation error",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message=message, status_code=422, details=details)


class RateLimitException(NotaException):
    """Rate limit exceeded exception."""

    def __init__(
        self,
        message: str = "Rate limit exceeded",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message=message, status_code=429, details=details)


class SubscriptionLimitException(NotaException):
    """Subscription limit exceeded exception."""

    def __init__(
        self,
        message: str = "Subscription limit exceeded",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message=message, status_code=402, details=details)


class ProcessingException(NotaException):
    """AI processing error exception."""

    def __init__(
        self,
        message: str = "Processing error",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message=message, status_code=500, details=details)
