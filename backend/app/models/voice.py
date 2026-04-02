"""
app/models/voice.py
───────────────────
Voice ORM model.
"""
import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Voice(Base):
    __tablename__ = "voices"

    id: Mapped[uuid.UUID] = mapped_column(
        sa.Uuid, primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        sa.Uuid, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(sa.String(100), nullable=False)
    type: Mapped[str] = mapped_column(
        sa.String(20), nullable=False
    )  # 'cloned' | 'designed' | 'preset'
    language: Mapped[str] = mapped_column(sa.String(10), nullable=False)
    ref_audio_path: Mapped[str | None] = mapped_column(sa.String(500), nullable=True)
    ref_text: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    speaker: Mapped[str | None] = mapped_column(sa.String(50), nullable=True)
    instruct: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    description: Mapped[str | None] = mapped_column(sa.Text, nullable=True)
    is_public: Mapped[bool] = mapped_column(sa.Boolean, default=False)
    preview_audio_path: Mapped[str | None] = mapped_column(
        sa.String(500), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    # relationships
    user = relationship("User", back_populates="voices")
    jobs = relationship("Job", back_populates="voice", lazy="selectin")
