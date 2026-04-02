"""
worker/tasks/clone_task.py
──────────────────────────
Celery task for voice cloning jobs.

Uses raw SQL (psycopg2) for database updates so the worker stays
fully independent from the backend's async stack.
"""
from __future__ import annotations

import logging
import os
import uuid
from datetime import datetime, timezone

import psycopg2
import psycopg2.extras

from worker.celery_app import app

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Database helpers (raw SQL — keeps worker independent of backend ORM)
# ---------------------------------------------------------------------------

# Register the UUID adapter so psycopg2 handles uuid.UUID transparently
psycopg2.extras.register_uuid()


def _get_dsn() -> str:
    """Build a libpq-compatible DSN from DATABASE_URL."""
    url = os.getenv("DATABASE_URL", "")
    # Strip async driver suffixes so psycopg2 can connect
    url = url.replace("postgresql+asyncpg://", "postgresql://")
    url = url.replace("+asyncpg", "")
    if not url:
        url = "postgresql://nichevoice:password@localhost:5432/nichevoice"
    return url


def _update_job(job_id: str, **kwargs) -> None:
    """Update a row in the ``jobs`` table via raw SQL."""
    if not kwargs:
        return

    # Auto-set timestamp columns based on status transitions
    status = kwargs.get("status")
    if status == "processing":
        kwargs.setdefault("started_at", datetime.now(timezone.utc))
    elif status in ("completed", "failed"):
        kwargs.setdefault("completed_at", datetime.now(timezone.utc))

    set_clauses = []
    values: list = []
    for col, val in kwargs.items():
        set_clauses.append(f"{col} = %s")
        values.append(val)
    values.append(uuid.UUID(job_id))

    sql = f"UPDATE jobs SET {', '.join(set_clauses)} WHERE id = %s"

    dsn = _get_dsn()
    conn = psycopg2.connect(dsn)
    try:
        with conn.cursor() as cur:
            cur.execute(sql, values)
        conn.commit()
    finally:
        conn.close()


def _refund_job_credits(job_id: str) -> None:
    """Refund credits charged for a failed job.

    1. Look up the job's ``credits_charged`` and ``user_id``.
    2. Add those credits back to ``credit_balances.balance``.
    3. Insert a ``refund`` transaction in ``credit_transactions``.
    4. Zero out ``credits_charged`` on the job.
    """
    dsn = _get_dsn()
    conn = psycopg2.connect(dsn)
    try:
        with conn.cursor() as cur:
            cur.execute(
                "SELECT user_id, credits_charged FROM jobs WHERE id = %s",
                (uuid.UUID(job_id),),
            )
            row = cur.fetchone()
            if row is None:
                logger.warning("refund: job %s not found", job_id)
                return

            user_id, credits = row
            if not credits or credits <= 0:
                return

            # Credit the user's balance
            cur.execute(
                "UPDATE credit_balances SET balance = balance + %s, "
                "updated_at = %s WHERE user_id = %s",
                (credits, datetime.now(timezone.utc), user_id),
            )

            # Record the refund transaction
            cur.execute(
                "INSERT INTO credit_transactions "
                "(id, user_id, amount, type, description, job_id, created_at) "
                "VALUES (%s, %s, %s, %s, %s, %s, %s)",
                (
                    uuid.uuid4(),
                    user_id,
                    credits,
                    "refund",
                    f"Automatic refund — clone job {job_id} failed",
                    uuid.UUID(job_id),
                    datetime.now(timezone.utc),
                ),
            )

            # Zero out the charge on the job
            cur.execute(
                "UPDATE jobs SET credits_charged = 0 WHERE id = %s",
                (uuid.UUID(job_id),),
            )

        conn.commit()
        logger.info("Refunded %d credits for job %s", credits, job_id)
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Celery task
# ---------------------------------------------------------------------------


@app.task(
    name="worker.tasks.clone_task.run_clone",
    bind=True,
    max_retries=1,
    acks_late=True,
)
def run_clone(
    self,
    job_id: str,
    text: str,
    language: str,
    ref_audio_path: str,
    output_path: str,
    ref_text: str = "",
    temperature: float = 0.9,
    top_p: float = 1.0,
    repetition_penalty: float = 1.05,
    max_tokens: int = 2048,
    seed: int = -1,
):
    """Execute a voice-cloning job end-to-end.

    Parameters are passed as JSON-serialisable primitives from the API layer.
    """
    logger.info("Starting clone job %s (%d chars)", job_id, len(text))
    _update_job(job_id, status="processing")

    try:
        from worker.engine.model_manager import ModelManager
        from worker.engine.qwen_clone import QwenCloneEngine

        manager = ModelManager()
        engine = QwenCloneEngine(manager)

        _, duration = engine.generate(
            text=text,
            language=language,
            ref_audio_path=ref_audio_path,
            output_path=output_path,
            ref_text=ref_text,
            temperature=temperature,
            top_p=top_p,
            repetition_penalty=repetition_penalty,
            max_tokens=max_tokens,
            seed=seed,
        )

        _update_job(
            job_id,
            status="completed",
            output_audio_path=output_path,
            output_duration_seconds=duration,
        )
        logger.info("Clone job %s completed (%.1fs audio)", job_id, duration)
        return {"status": "completed", "duration": duration}

    except Exception as exc:
        logger.exception("Clone job %s failed", job_id)
        _update_job(
            job_id,
            status="failed",
            error_message=str(exc)[:1000],
        )
        _refund_job_credits(job_id)
        raise
