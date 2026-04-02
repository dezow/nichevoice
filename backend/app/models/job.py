"""
app/models/job.py
─────────────────
Job ORM model.
"""
import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[uuid.UUID] = mapped_column(
        sa.Uuid, primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        sa.Uuid, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    voice_id: Mapped[uuid.UUID] = mapped_column(
        sa.Uuid, sa.ForeignKey("voices.id", ondelete="SET NULL"), nullable=True
    )
    type: Mapped[str] = mapped_column(
        sa.String(20), nullable=False
    )  # 'tts' | 'clone' | 'design'
    status: Mapped[str] = mapped_column(
        sa.String(20), nullable=False, default="pending"
    )  # 'pending' | 'processing' | 'completed' | 'failed'
    input_text: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    language: Mapped[str] = mapped_column(sa.String(10), nullable=False, default="fr")
    parameters: Mapped[dict] = mapped_column(JSONB, default=dict)
    output_audio_path: Mapped[str | None] = mapped_column(
        sa.String(500), nullable=True
    )
    output_duration_seconds: Mapped[float | None] = mapped_column(
        sa.Float, nullable=True
    )
    credits_charged: Mapped[int] = mapped_column(sa.Integer, default=0)
    celery_task_id: Mapped[str | None] = mapped_column(sa.String(255), nullable=True)
    started_at: Mapped[datetime | None] = mapped_column(
        sa.DateTime(timezone=True), nullable=True
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        sa.DateTime(timezone=True), nullable=True
    )
    error_message: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    # relationships
    user = relationship("User", back_populates="jobs")
    voice = relationship("Voice", back_populates="jobs")
