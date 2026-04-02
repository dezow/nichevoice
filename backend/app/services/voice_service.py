"""
app/services/voice_service.py
─────────────────────────────
Voice CRUD operations.
"""
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import VoiceNotFoundError
from app.models.voice import Voice


async def create_cloned_voice(
    db: AsyncSession,
    user_id: uuid.UUID,
    name: str,
    language: str,
    ref_audio_path: str,
    ref_text: str | None = None,
) -> Voice:
    """Create a voice from a reference audio clip."""
    voice = Voice(
        id=uuid.uuid4(),
        user_id=user_id,
        name=name,
        type="cloned",
        language=language,
        ref_audio_path=ref_audio_path,
        ref_text=ref_text,
    )
    db.add(voice)
    await db.flush()
    return voice


async def create_designed_voice(
    db: AsyncSession,
    user_id: uuid.UUID,
    name: str,
    speaker: str,
    instruct: str,
    language: str,
) -> Voice:
    """Create a voice using a preset speaker and instruct prompt."""
    voice = Voice(
        id=uuid.uuid4(),
        user_id=user_id,
        name=name,
        type="designed",
        language=language,
        speaker=speaker,
        instruct=instruct,
    )
    db.add(voice)
    await db.flush()
    return voice


async def get_user_voices(
    db: AsyncSession,
    user_id: uuid.UUID,
) -> list[Voice]:
    """Get all voices belonging to a user."""
    result = await db.execute(
        select(Voice)
        .where(Voice.user_id == user_id)
        .order_by(Voice.created_at.desc())
    )
    return list(result.scalars().all())


async def get_voice(
    db: AsyncSession,
    voice_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Voice | None:
    """Get a single voice, ensuring it belongs to the user."""
    result = await db.execute(
        select(Voice).where(Voice.id == voice_id, Voice.user_id == user_id)
    )
    return result.scalar_one_or_none()


async def delete_voice(
    db: AsyncSession,
    voice_id: uuid.UUID,
    user_id: uuid.UUID,
) -> None:
    """Delete a voice belonging to the user."""
    result = await db.execute(
        select(Voice).where(Voice.id == voice_id, Voice.user_id == user_id)
    )
    voice = result.scalar_one_or_none()
    if voice is None:
        raise VoiceNotFoundError(str(voice_id))

    await db.delete(voice)
    await db.flush()
