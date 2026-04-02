"""
app/core/exceptions.py
──────────────────────
Custom exceptions mapped to HTTP error responses.
"""
from fastapi import HTTPException, status


class InsufficientCreditsError(HTTPException):
    def __init__(self, required: int = 0, available: int = 0):
        super().__init__(
            status_code=status.HTTP_402_PAYMENT_REQUIRED,
            detail=(
                f"Insufficient credits. Required: {required}, available: {available}"
            ),
        )


class VoiceNotFoundError(HTTPException):
    def __init__(self, voice_id: str | None = None):
        detail = "Voice not found"
        if voice_id:
            detail = f"Voice not found: {voice_id}"
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=detail,
        )


class JobNotFoundError(HTTPException):
    def __init__(self, job_id: str | None = None):
        detail = "Job not found"
        if job_id:
            detail = f"Job not found: {job_id}"
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=detail,
        )
