"""
app/services/job_service.py
───────────────────────────
Job lifecycle management.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.job import Job


async def create_job(
    db: AsyncSession,
    user_id: uuid.UUID,
    voice_id: uuid.UUID,
    text: str,
    language: str,
    job_type: str,
    params: dict,
) -> Job:
    """Create a new job with status=pending."""
    job = Job(
        id=uuid.uuid4(),
        user_id=user_id,
        voice_id=voice_id,
        type=job_type,
        status="pending",
        input_text=text,
        language=language,
        parameters=params,
    )
    db.add(job)
    await db.flush()
    return job


async def update_job_status(
    db: AsyncSession,
    job_id: uuid.UUID,
    status: str,
    output_path: str | None = None,
    duration: float | None = None,
    error: str | None = None,
    credits_charged: int | None = None,
    celery_task_id: str | None = None,
) -> Job | None:
    """Update a job's status and optional result fields."""
    result = await db.execute(select(Job).where(Job.id == job_id))
    job = result.scalar_one_or_none()
    if job is None:
        return None

    job.status = status
    now = datetime.now(timezone.utc)

    if status == "processing":
        job.started_at = now
    elif status in ("completed", "failed"):
        job.completed_at = now

    if output_path is not None:
        job.output_audio_path = output_path
    if duration is not None:
        job.output_duration_seconds = duration
    if error is not None:
        job.error_message = error
    if credits_charged is not None:
        job.credits_charged = credits_charged
    if celery_task_id is not None:
        job.celery_task_id = celery_task_id

    await db.flush()
    return job


async def get_job(
    db: AsyncSession,
    job_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Job | None:
    """Get a job belonging to a user."""
    result = await db.execute(
        select(Job).where(Job.id == job_id, Job.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def get_user_jobs(
    db: AsyncSession,
    user_id: uuid.UUID,
    page: int = 1,
    per_page: int = 20,
) -> tuple[list[Job], int]:
    """Get paginated jobs for a user, ordered by newest first."""
    # Total count
    count_result = await db.execute(
        select(func.count()).select_from(Job).where(Job.user_id == user_id)
    )
    total = count_result.scalar_one()

    # Paginated results
    offset = (page - 1) * per_page
    result = await db.execute(
        select(Job)
        .where(Job.user_id == user_id)
        .order_by(Job.created_at.desc())
        .offset(offset)
        .limit(per_page)
    )
    jobs = list(result.scalars().all())

    return jobs, total
