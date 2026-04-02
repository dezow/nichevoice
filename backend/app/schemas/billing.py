"""
app/schemas/billing.py
──────────────────────
Pydantic v2 schemas for billing / Stripe endpoints.
"""
from datetime import datetime

from pydantic import BaseModel


class CheckoutRequest(BaseModel):
    plan: str | None = None
    credit_pack: str | None = None


class CheckoutResponse(BaseModel):
    checkout_url: str


class SubscriptionResponse(BaseModel):
    plan: str
    status: str
    current_period_start: datetime | None = None
    current_period_end: datetime | None = None

    model_config = {"from_attributes": True}
