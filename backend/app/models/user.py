"""
app/models/user.py
──────────────────
User ORM model.
"""
import uuid
from datetime import datetime, timezone

import sqlalchemy as sa
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        sa.Uuid, primary_key=True, default=uuid.uuid4
    )
    email: Mapped[str] = mapped_column(
        sa.String(320), unique=True, nullable=False, index=True
    )
    password_hash: Mapped[str] = mapped_column(sa.String(128), nullable=False)
    name: Mapped[str] = mapped_column(sa.String(100), nullable=False)
    language: Mapped[str] = mapped_column(sa.String(10), default="fr")
    stripe_customer_id: Mapped[str | None] = mapped_column(
        sa.String(255), nullable=True
    )
    email_verified: Mapped[bool] = mapped_column(sa.Boolean, default=False)
    is_active: Mapped[bool] = mapped_column(sa.Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
    )
    updated_at: Mapped[datetime] = mapped_column(
        sa.DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    # relationships
    voices = relationship("Voice", back_populates="user", lazy="selectin")
    jobs = relationship("Job", back_populates="user", lazy="selectin")
    credit_balance = relationship(
        "CreditBalance", back_populates="user", uselist=False, lazy="selectin"
    )
    credit_transactions = relationship(
        "CreditTransaction", back_populates="user", lazy="selectin"
    )
    subscriptions = relationship(
        "Subscription", back_populates="user", lazy="selectin"
    )
