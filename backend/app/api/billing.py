"""
app/api/billing.py
──────────────────
Billing endpoints: checkout, subscription, cancel, credits.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.dependencies import get_current_user
from app.database import get_db
from app.models.credit import CreditBalance, CreditTransaction
from app.models.subscription import Subscription
from app.models.user import User
from app.schemas.billing import (
    CheckoutRequest,
    CheckoutResponse,
    SubscriptionResponse,
)
from app.schemas.credit import CreditBalanceResponse, CreditTransactionResponse
from app.services.stripe_service import create_checkout_session

router = APIRouter(prefix="/api/billing", tags=["billing"])


@router.post("/checkout", response_model=CheckoutResponse)
async def create_checkout(
    body: CheckoutRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Create a Stripe Checkout Session for a plan upgrade or credit pack purchase."""
    if not body.plan and not body.credit_pack:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Specify either 'plan' or 'credit_pack'",
        )

    try:
        checkout_url = await create_checkout_session(
            user=user,
            plan=body.plan,
            credit_pack=body.credit_pack,
            success_url=f"{settings.FRONTEND_URL}/billing?success=true",
            cancel_url=f"{settings.FRONTEND_URL}/billing?canceled=true",
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    # Persist Stripe customer ID if it was created
    if not user.stripe_customer_id:
        await db.flush()

    return CheckoutResponse(checkout_url=checkout_url)


@router.get("/subscription", response_model=SubscriptionResponse)
async def get_subscription(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get the current user's active subscription."""
    result = await db.execute(
        select(Subscription)
        .where(Subscription.user_id == user.id, Subscription.status == "active")
        .order_by(Subscription.created_at.desc())
        .limit(1)
    )
    subscription = result.scalar_one_or_none()

    if subscription is None:
        return SubscriptionResponse(plan="free", status="active")

    return SubscriptionResponse.model_validate(subscription)


@router.post("/cancel", status_code=status.HTTP_200_OK)
async def cancel_subscription(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Cancel the current user's active paid subscription."""
    import stripe

    stripe.api_key = settings.STRIPE_SECRET_KEY

    result = await db.execute(
        select(Subscription)
        .where(
            Subscription.user_id == user.id,
            Subscription.status == "active",
            Subscription.plan != "free",
        )
        .order_by(Subscription.created_at.desc())
        .limit(1)
    )
    subscription = result.scalar_one_or_none()

    if subscription is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active paid subscription to cancel",
        )

    # Cancel on Stripe (at period end)
    if subscription.stripe_subscription_id and settings.STRIPE_SECRET_KEY:
        try:
            stripe.Subscription.modify(
                subscription.stripe_subscription_id,
                cancel_at_period_end=True,
            )
        except stripe.error.StripeError as e:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Stripe error: {str(e)}",
            )

    subscription.status = "canceled"
    await db.flush()

    return {"detail": "Subscription canceled. It will remain active until the end of the current billing period."}


@router.get("/credits")
async def get_credits(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get credit balance and recent transactions."""
    # Balance
    result = await db.execute(
        select(CreditBalance).where(CreditBalance.user_id == user.id)
    )
    balance_row = result.scalar_one_or_none()
    balance = CreditBalanceResponse(
        balance=balance_row.balance if balance_row else 0,
        total_purchased=balance_row.total_purchased if balance_row else 0,
    )

    # Recent transactions (last 50)
    result = await db.execute(
        select(CreditTransaction)
        .where(CreditTransaction.user_id == user.id)
        .order_by(CreditTransaction.created_at.desc())
        .limit(50)
    )
    transactions = [
        CreditTransactionResponse.model_validate(t)
        for t in result.scalars().all()
    ]

    return {
        "balance": balance,
        "transactions": transactions,
    }
