"""
app/models/subscription.py
──────────────────────────
Subscription ORM model.
"""
import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[uuid.UUID] = mapped_column(
        sa.Uuid, primary_key=True, default=uuid.uuid4
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        sa.Uuid, sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    stripe_subscription_id: Mapped[str | None] = mapped_column(
        sa.String(255), unique=True, nullable=True
    )
    plan: Mapped[str] = mapped_column(
        sa.String(20), nullable=False, default="free"
    )  # 'free' | 'starter' | 'creator' | 'pro'
    status: Mapped[str] = mapped_column(
        sa.String(20), nullable=False, default="active"
    )  # 'active' | 'canceled' | 'past_due'
    current_period_start: Mapped[datetime | None] = mapped_column(
        sa.DateTime(timezone=True), nullable=True
    )
    current_period_end: Mapped[datetime | None] = mapped_column(
        sa.DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )

    # relationships
    user = relationship("User", back_populates="subscriptions")
