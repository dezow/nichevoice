"""
worker/celery_app.py
────────────────────
Celery application for the NicheVoice GPU worker.

Run:
    celery -A worker.celery_app worker -Q gpu --loglevel=info
"""
from celery import Celery
import os

from dotenv import load_dotenv

load_dotenv()

app = Celery("nichevoice")

app.config_from_object({
    "broker_url": os.getenv("REDIS_URL", "redis://localhost:6379/0"),
    "result_backend": os.getenv("REDIS_URL", "redis://localhost:6379/1"),
    "task_serializer": "json",
    "result_serializer": "json",
    "accept_content": ["json"],
    "worker_concurrency": 1,            # GPU: 1 task at a time
    "worker_prefetch_multiplier": 1,
    "task_acks_late": True,
    "task_time_limit": 300,              # 5 min max
    "task_soft_time_limit": 240,
    "task_routes": {
        "worker.tasks.*": {"queue": "gpu"},
    },
    "include": [
        "worker.tasks.clone_task",
        "worker.tasks.design_task",
    ],
})
