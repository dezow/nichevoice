"""
app/services/stripe_service.py
──────────────────────────────
Stripe checkout, webhook handling, and subscription management.
"""
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path

import stripe
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.subscription import Subscription
from app.models.user import User

# Ensure shared module is importable
_project_root = str(Path(__file__).resolve().parent.parent.parent.parent)
if _project_root not in sys.path:
    sys.path.insert(0, _project_root)

from shared.constants import CREDIT_PACKS, PLANS

stripe.api_key = settings.STRIPE_SECRET_KEY

# Stripe price IDs would be configured per-environment; these are
# looked up by plan/pack name during checkout creation.
# In production, map plan names to actual Stripe Price IDs.
_PLAN_PRICE_MAP: dict[str, str] = {
    "starter": "price_starter",
    "creator": "price_creator",
    "pro": "price_pro",
}

_PACK_PRICE_MAP: dict[str, str] = {
    "pack_10k": "price_pack_10k",
    "pack_50k": "price_pack_50k",
    "pack_200k": "price_pack_200k",
    "pack_1m": "price_pack_1m",
}


async def create_checkout_session(
    user: User,
    plan: str | None = None,
    credit_pack: str | None = None,
    success_url: str = "",
    cancel_url: str = "",
) -> str:
    """
    Create a Stripe Checkout Session for a subscription plan upgrade
    or a one-time credit pack purchase. Returns the checkout URL.
    """
    if not settings.STRIPE_SECRET_KEY:
        raise ValueError("Stripe is not configured")

    # Ensure the user has a Stripe customer ID
    customer_id = user.stripe_customer_id
    if not customer_id:
        customer = stripe.Customer.create(
            email=user.email,
            name=user.name,
            metadata={"user_id": str(user.id)},
        )
        customer_id = customer.id
        # Note: caller should persist user.stripe_customer_id = customer_id

    session_params: dict = {
        "customer": customer_id,
        "success_url": success_url or f"{settings.FRONTEND_URL}/billing?success=true",
        "cancel_url": cancel_url or f"{settings.FRONTEND_URL}/billing?canceled=true",
        "metadata": {"user_id": str(user.id)},
    }

    if plan and plan in _PLAN_PRICE_MAP:
        # Subscription checkout
        session_params["mode"] = "subscription"
        session_params["line_items"] = [
            {"price": _PLAN_PRICE_MAP[plan], "quantity": 1}
        ]
        session_params["metadata"]["plan"] = plan
    elif credit_pack and credit_pack in _PACK_PRICE_MAP:
        # One-time credit pack purchase
        session_params["mode"] = "payment"
        session_params["line_items"] = [
            {"price": _PACK_PRICE_MAP[credit_pack], "quantity": 1}
        ]
        session_params["metadata"]["credit_pack"] = credit_pack
    else:
        raise ValueError("Invalid plan or credit pack")

    session = stripe.checkout.Session.create(**session_params)
    return session.url


async def handle_webhook(
    db: AsyncSession,
    payload: bytes,
    sig_header: str,
) -> None:
    """
    Process incoming Stripe webhook events.
    Verifies signature and dispatches to the appropriate handler.
    """
    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
        )
    except stripe.error.SignatureVerificationError:
        raise ValueError("Invalid Stripe webhook signature")

    event_type = event["type"]
    data = event["data"]["object"]

    if event_type == "checkout.session.completed":
        await _handle_checkout_completed(db, data)
    elif event_type == "invoice.paid":
        await _handle_invoice_paid(db, data)
    elif event_type == "customer.subscription.deleted":
        await _handle_subscription_deleted(db, data)


async def _handle_checkout_completed(
    db: AsyncSession,
    session_data: dict,
) -> None:
    """Handle a completed checkout session."""
    from app.services.credit_service import add_credits

    metadata = session_data.get("metadata", {})
    user_id_str = metadata.get("user_id")
    if not user_id_str:
        return

    user_id = uuid.UUID(user_id_str)

    # Store Stripe customer ID on user if not already set
    customer_id = session_data.get("customer")
    if customer_id:
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()
        if user and not user.stripe_customer_id:
            user.stripe_customer_id = customer_id

    # Credit pack purchase
    credit_pack = metadata.get("credit_pack")
    if credit_pack and credit_pack in CREDIT_PACKS:
        pack = CREDIT_PACKS[credit_pack]
        await add_credits(
            db,
            user_id,
            amount=pack["credits"],
            type="purchase",
            description=f"Purchased {credit_pack}",
            stripe_payment_id=session_data.get("payment_intent"),
        )
        return

    # Subscription purchase
    plan = metadata.get("plan")
    if plan and plan in PLANS:
        stripe_sub_id = session_data.get("subscription")
        now = datetime.now(timezone.utc)

        # Deactivate existing subscriptions
        result = await db.execute(
            select(Subscription).where(
                Subscription.user_id == user_id,
                Subscription.status == "active",
            )
        )
        for old_sub in result.scalars().all():
            old_sub.status = "canceled"

        # Create new subscription
        new_sub = Subscription(
            id=uuid.uuid4(),
            user_id=user_id,
            stripe_subscription_id=stripe_sub_id,
            plan=plan,
            status="active",
            current_period_start=now,
        )
        db.add(new_sub)

        # Add monthly credits
        monthly_credits = PLANS[plan]["credits_monthly"]
        await add_credits(
            db,
            user_id,
            amount=monthly_credits,
            type="subscription",
            description=f"Monthly credits for {plan} plan",
        )


async def _handle_invoice_paid(
    db: AsyncSession,
    invoice_data: dict,
) -> None:
    """Handle a paid invoice (subscription renewal)."""
    from app.services.credit_service import add_credits

    sub_id = invoice_data.get("subscription")
    if not sub_id:
        return

    result = await db.execute(
        select(Subscription).where(Subscription.stripe_subscription_id == sub_id)
    )
    subscription = result.scalar_one_or_none()
    if not subscription:
        return

    # Update period
    period_start = invoice_data.get("period_start")
    period_end = invoice_data.get("period_end")
    if period_start:
        subscription.current_period_start = datetime.fromtimestamp(
            period_start, tz=timezone.utc
        )
    if period_end:
        subscription.current_period_end = datetime.fromtimestamp(
            period_end, tz=timezone.utc
        )

    # Add monthly credits for renewal
    plan = subscription.plan
    if plan in PLANS:
        monthly_credits = PLANS[plan]["credits_monthly"]
        await add_credits(
            db,
            subscription.user_id,
            amount=monthly_credits,
            type="subscription",
            description=f"Monthly renewal credits for {plan} plan",
        )


async def _handle_subscription_deleted(
    db: AsyncSession,
    sub_data: dict,
) -> None:
    """Handle a canceled/deleted subscription: downgrade to free."""
    stripe_sub_id = sub_data.get("id")
    if not stripe_sub_id:
        return

    result = await db.execute(
        select(Subscription).where(
            Subscription.stripe_subscription_id == stripe_sub_id
        )
    )
    subscription = result.scalar_one_or_none()
    if not subscription:
        return

    subscription.status = "canceled"

    # Create a free subscription
    free_sub = Subscription(
        id=uuid.uuid4(),
        user_id=subscription.user_id,
        plan="free",
        status="active",
        current_period_start=datetime.now(timezone.utc),
    )
    db.add(free_sub)
