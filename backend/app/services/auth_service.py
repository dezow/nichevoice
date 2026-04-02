"""
app/services/auth_service.py
────────────────────────────
User registration, authentication, and lookup.
"""
import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_password, verify_password
from app.models.credit import CreditBalance
from app.models.subscription import Subscription
from app.models.user import User


async def register_user(
    db: AsyncSession,
    email: str,
    password: str,
    name: str,
) -> User:
    """
    Register a new user: hash password, create user row,
    initialize credit balance with 5000 free credits,
    and create a free-tier subscription.
    """
    # Check for existing user
    result = await db.execute(select(User).where(User.email == email))
    if result.scalar_one_or_none() is not None:
        raise ValueError("A user with this email already exists")

    user = User(
        id=uuid.uuid4(),
        email=email,
        password_hash=hash_password(password),
        name=name,
    )
    db.add(user)
    await db.flush()

    # Create initial credit balance (5000 free credits)
    credit_balance = CreditBalance(
        id=uuid.uuid4(),
        user_id=user.id,
        balance=5000,
        total_purchased=0,
    )
    db.add(credit_balance)

    # Create free subscription
    now = datetime.now(timezone.utc)
    subscription = Subscription(
        id=uuid.uuid4(),
        user_id=user.id,
        plan="free",
        status="active",
        current_period_start=now,
    )
    db.add(subscription)

    await db.flush()
    return user


async def authenticate_user(
    db: AsyncSession,
    email: str,
    password: str,
) -> User | None:
    """Verify email/password and return the user, or None if invalid."""
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if user is None:
        return None
    if not verify_password(password, user.password_hash):
        return None
    if not user.is_active:
        return None

    return user


async def get_user_by_id(
    db: AsyncSession,
    user_id: uuid.UUID,
) -> User | None:
    """Look up a user by primary key."""
    result = await db.execute(select(User).where(User.id == user_id))
    return result.scalar_one_or_none()
