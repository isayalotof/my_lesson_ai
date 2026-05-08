"""Background tasks module."""

from app.tasks.celery_app import celery_app
from app.tasks.lesson_processing import process_lesson_task

__all__ = ["celery_app", "process_lesson_task"]
