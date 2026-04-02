"""
app/schemas/credit.py
─────────────────────
Pydantic v2 schemas for credits and transactions.
"""
import uuid
from datetime import datetime

from pydantic import BaseModel


class CreditBalanceResponse(BaseModel):
    balance: int
    total_purchased: int

    model_config = {"from_attributes": True}


class CreditTransactionResponse(BaseModel):
    id: uuid.UUID
    amount: int
    type: str
    description: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}
