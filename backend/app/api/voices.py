"""
app/api/voices.py
─────────────────
Voice management endpoints: list, clone, design, presets, get, delete.
"""
import sys
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.dependencies import get_current_user
from app.core.exceptions import VoiceNotFoundError
from app.database import get_db
from app.models.user import User
from app.schemas.voice import VoiceCreateDesign, VoicePresetResponse, VoiceResponse
from app.services.voice_service import (
    create_cloned_voice,
    create_designed_voice,
    delete_voice,
    get_user_voices,
    get_voice,
)

# Ensure shared module is importable
_project_root = str(Path(__file__).resolve().parent.parent.parent.parent)
if _project_root not in sys.path:
    sys.path.insert(0, _project_root)

from shared.constants import VOICE_PRESETS

router = APIRouter(prefix="/api/voices", tags=["voices"])

UPLOAD_DIR = Path(settings.STORAGE_ROOT) / "voice_refs"


@router.get("/", response_model=list[VoiceResponse])
async def list_voices(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """List all voices belonging to the current user."""
    voices = await get_user_voices(db, user.id)
    return [VoiceResponse.model_validate(v) for v in voices]


@router.post("/clone", response_model=VoiceResponse, status_code=status.HTTP_201_CREATED)
async def clone_voice(
    ref_audio: UploadFile = File(...),
    name: str = Form(...),
    language: str = Form("fr"),
    ref_text: str = Form(None),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Clone a voice from a reference audio file."""
    # Validate file type
    filename = ref_audio.filename or "upload.wav"
    ext = Path(filename).suffix.lower()
    allowed = {".mp3", ".wav", ".flac", ".ogg", ".m4a", ".opus"}
    if ext not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format: {ext}. Allowed: {', '.join(allowed)}",
        )

    # Save reference audio
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    file_id = uuid.uuid4().hex
    audio_path = UPLOAD_DIR / f"{file_id}{ext}"

    content = await ref_audio.read()
    audio_path.write_bytes(content)

    voice = await create_cloned_voice(
        db,
        user_id=user.id,
        name=name,
        language=language,
        ref_audio_path=str(audio_path),
        ref_text=ref_text,
    )
    return VoiceResponse.model_validate(voice)


@router.post("/design", response_model=VoiceResponse, status_code=status.HTTP_201_CREATED)
async def design_voice(
    body: VoiceCreateDesign,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a designed voice using a preset speaker and instruct prompt."""
    from shared.constants import VALID_SPEAKERS

    if body.speaker not in VALID_SPEAKERS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid speaker. Choose from: {', '.join(VALID_SPEAKERS)}",
        )

    voice = await create_designed_voice(
        db,
        user_id=user.id,
        name=body.name,
        speaker=body.speaker,
        instruct=body.instruct,
        language=body.language,
    )
    return VoiceResponse.model_validate(voice)


@router.get("/presets", response_model=list[VoicePresetResponse])
async def list_presets():
    """List the 9 built-in voice presets."""
    presets = []
    for name, info in VOICE_PRESETS.items():
        presets.append(
            VoicePresetResponse(
                name=name,
                gender=info["gender"],
                origin=info["origin"],
                description=info["description"],
            )
        )
    return presets


@router.get("/{voice_id}", response_model=VoiceResponse)
async def get_voice_detail(
    voice_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get details of a specific voice."""
    voice = await get_voice(db, voice_id, user.id)
    if voice is None:
        raise VoiceNotFoundError(str(voice_id))
    return VoiceResponse.model_validate(voice)


@router.delete("/{voice_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_voice(
    voice_id: uuid.UUID,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete a voice."""
    await delete_voice(db, voice_id, user.id)
