"""
app/schemas/voice.py
────────────────────
Pydantic v2 schemas for voice endpoints.
"""
import uuid
from datetime import datetime

from pydantic import BaseModel, Field


class VoiceCreateClone(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    language: str = Field(default="fr", max_length=10)


class VoiceCreateDesign(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    speaker: str = Field(min_length=1, max_length=50)
    instruct: str = Field(min_length=1, max_length=1000)
    language: str = Field(default="fr", max_length=10)


class VoiceResponse(BaseModel):
    id: uuid.UUID
    name: str
    type: str
    language: str
    speaker: str | None = None
    instruct: str | None = None
    description: str | None = None
    preview_audio_path: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class VoicePresetResponse(BaseModel):
    name: str
    gender: str
    origin: str
    description: str
