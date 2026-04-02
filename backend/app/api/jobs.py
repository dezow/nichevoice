"""
app/api/jobs.py
───────────────
Generation job endpoints: create, list, status, download audio.
"""
import sys
import uuid
from pathlib import Path

from celery import Celery
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.dependencies import get_current_user
from app.core.exceptions import JobNotFoundError
from app.database import get_db
from app.models.user import User
from app.schemas.job import GenerateRequest, JobListResponse, JobResponse
from app.services.credit_service import charge_credits, get_balance
from app.services.job_service import create_job, get_job, get_user_jobs, update_job_status
from app.services.voice_service import get_voice

# Ensure shared module is importable
_project_root = str(Path(__file__).resolve().parent.parent.parent.parent)
if _project_root not in sys.path:
    sys.path.insert(0, _project_root)

from shared.constants import CREDIT_COST_PER_CHAR, MAX_TEXT_LENGTH

# Celery proxy for dispatching tasks to the GPU worker
celery_app = Celery("nichevoice", broker=settings.REDIS_URL)

router = APIRouter(prefix="/api/generate", tags=["generate"])


@router.post("/", response_model=JobResponse, status_code=status.HTTP_202_ACCEPTED)
async def create_generation(
    body: GenerateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Create a TTS generation job. Checks credits, creates a pending job,
    and dispatches the task to the Celery GPU worker.
    """
    # Validate text length
    if len(body.text) > MAX_TEXT_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Text exceeds maximum length of {MAX_TEXT_LENGTH} characters",
        )

    # Verify voice exists and belongs to user
    voice = await get_voice(db, body.voice_id, user.id)
    if voice is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Voice not found",
        )

    # Calculate credit cost
    credits_needed = len(body.text) * CREDIT_COST_PER_CHAR

    # Check and charge credits
    balance = await get_balance(db, user.id)
    if balance < credits_needed:
        raise HTTPException(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=f"Insufficient credits. Need {credits_needed}, have {balance}",
        )

    # Determine job type based on voice type
    if voice.type == "cloned":
        job_type = "clone"
        task_name = "worker.tasks.clone_task.run_clone"
    elif voice.type == "designed":
        job_type = "design"
        task_name = "worker.tasks.design_task.run_design"
    else:
        job_type = "tts"
        task_name = "worker.tasks.tts_task.run_tts"

    params = {
        "temperature": body.temperature,
        "top_p": body.top_p,
        "repetition_penalty": body.repetition_penalty,
    }

    # Create job
    job = await create_job(
        db,
        user_id=user.id,
        voice_id=body.voice_id,
        text=body.text,
        language=body.language,
        job_type=job_type,
        params=params,
    )

    # Charge credits
    await charge_credits(
        db,
        user_id=user.id,
        amount=credits_needed,
        description=f"TTS generation ({len(body.text)} chars)",
        job_id=job.id,
    )

    # Update job with credits charged
    job.credits_charged = credits_needed
    await db.flush()

    # Dispatch Celery task
    task = celery_app.send_task(
        task_name,
        args=[
            str(job.id),
            str(user.id),
            str(voice.id),
            body.text,
            body.language,
            params,
        ],
    )

    # Store celery task ID
    await update_job_status(db, job.id, "pending", celery_task_id=task.id)

    return JobResponse.model_validate(job)


@router.get("/", response_model=JobListResponse)
async def list_jobs(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List the current user's generation jobs with pagination."""
    jobs, total = await get_user_jobs(db, user.id, page, per_page)
    return JobListResponse(
        jobs=[JobResponse.model_validate(j) for j in jobs],
        total=total,
        page=page,
    )


@router.get("/{job_id}", response_model=JobResponse)
async def get_job_status(
    job_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the status and details of a specific job."""
    job = await get_job(db, job_id, user.id)
    if job is None:
        raise JobNotFoundError(str(job_id))
    return JobResponse.model_validate(job)


@router.get("/{job_id}/audio")
async def download_audio(
    job_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Download the generated audio file for a completed job."""
    job = await get_job(db, job_id, user.id)
    if job is None:
        raise JobNotFoundError(str(job_id))

    if job.status != "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Job is not completed (status: {job.status})",
        )

    if not job.output_audio_path:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No audio file available for this job",
        )

    audio_path = Path(job.output_audio_path)
    if not audio_path.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audio file not found on disk",
        )

    return FileResponse(
        path=str(audio_path),
        media_type="audio/wav",
        filename=f"nichevoice_{job_id}.wav",
    )
