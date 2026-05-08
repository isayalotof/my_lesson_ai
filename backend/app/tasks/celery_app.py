"""Celery application configuration."""

from celery import Celery

from app.config import settings

celery_app = Celery(
    "nota",
    broker=str(settings.redis_url),
    backend=str(settings.redis_url),
    include=["app.tasks.lesson_processing"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=600,  # 10 minutes max
    worker_prefetch_multiplier=1,
    task_acks_late=True,
    task_reject_on_worker_lost=True,
)

# Task routes
celery_app.conf.task_routes = {
    "app.tasks.lesson_processing.*": {"queue": "lessons"},
}
