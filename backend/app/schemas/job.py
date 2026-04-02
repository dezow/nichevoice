"""
app/schemas/job.py
──────────────────
Pydantic v2 schemas for generation job endpoints.
"""
import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class GenerateRequest(BaseModel):
    voice_id: uuid.UUID
    text: str = Field(min_length=1, max_length=5000)
    language: str = Field(default="fr", max_length=10)
    temperature: float = Field(default=0.9, ge=0.0, le=2.0)
    top_p: float = Field(default=1.0, ge=0.0, le=1.0)
    repetition_penalty: float = Field(default=1.05, ge=0.5, le=3.0)


class JobResponse(BaseModel):
    id: uuid.UUID
    type: str
    status: str
    input_text: str | None = None
    language: str
    credits_charged: int
    output_duration_seconds: float | None = None
    created_at: datetime
    completed_at: datetime | None = None
    error_message: str | None = None

    model_config = {"from_attributes": True}


class JobListResponse(BaseModel):
    jobs: list[JobResponse]
    total: int
    page: int
