"""
app/services/credit_service.py
──────────────────────────────
Atomic credit balance operations.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import InsufficientCreditsError
from app.models.credit import CreditBalance, CreditTransaction


async def get_balance(db: AsyncSession, user_id: uuid.UUID) -> int:
    """Return the current credit balance for a user."""
    result = await db.execute(
        select(CreditBalance).where(CreditBalance.user_id == user_id)
    )
    row = result.scalar_one_or_none()
    return row.balance if row else 0


async def charge_credits(
    db: AsyncSession,
    user_id: uuid.UUID,
    amount: int,
    description: str,
    job_id: uuid.UUID | None = None,
) -> CreditTransaction:
    """
    Debit credits atomically. Raises InsufficientCreditsError if the
    balance is too low.
    """
    result = await db.execute(
        select(CreditBalance)
        .where(CreditBalance.user_id == user_id)
        .with_for_update()
    )
    balance_row = result.scalar_one_or_none()

    if balance_row is None or balance_row.balance < amount:
        available = balance_row.balance if balance_row else 0
        raise InsufficientCreditsError(required=amount, available=available)

    balance_row.balance -= amount
    balance_row.updated_at = datetime.now(timezone.utc)

    txn = CreditTransaction(
        id=uuid.uuid4(),
        user_id=user_id,
        amount=-amount,
        type="usage",
        description=description,
        job_id=job_id,
    )
    db.add(txn)
    await db.flush()
    return txn


async def add_credits(
    db: AsyncSession,
    user_id: uuid.UUID,
    amount: int,
    type: str,
    description: str,
    stripe_payment_id: str | None = None,
) -> CreditTransaction:
    """Add credits to a user's balance (purchase, subscription, bonus)."""
    result = await db.execute(
        select(CreditBalance)
        .where(CreditBalance.user_id == user_id)
        .with_for_update()
    )
    balance_row = result.scalar_one_or_none()

    if balance_row is None:
        balance_row = CreditBalance(
            id=uuid.uuid4(),
            user_id=user_id,
            balance=0,
            total_purchased=0,
        )
        db.add(balance_row)
        await db.flush()

    balance_row.balance += amount
    if type == "purchase":
        balance_row.total_purchased += amount
    balance_row.updated_at = datetime.now(timezone.utc)

    txn = CreditTransaction(
        id=uuid.uuid4(),
        user_id=user_id,
        amount=amount,
        type=type,
        description=description,
        stripe_payment_id=stripe_payment_id,
    )
    db.add(txn)
    await db.flush()
    return txn


async def refund_credits(
    db: AsyncSession,
    user_id: uuid.UUID,
    amount: int,
    job_id: uuid.UUID,
) -> CreditTransaction:
    """Refund credits when a job fails."""
    result = await db.execute(
        select(CreditBalance)
        .where(CreditBalance.user_id == user_id)
        .with_for_update()
    )
    balance_row = result.scalar_one_or_none()

    if balance_row is not None:
        balance_row.balance += amount
        balance_row.updated_at = datetime.now(timezone.utc)

    txn = CreditTransaction(
        id=uuid.uuid4(),
        user_id=user_id,
        amount=amount,
        type="refund",
        description=f"Refund for failed job {job_id}",
        job_id=job_id,
    )
    db.add(txn)
    await db.flush()
    return txn
