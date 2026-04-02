"""
app/main.py
───────────
FastAPI application entry point for the NicheVoice SaaS platform.
"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, audio, billing, jobs, voices, webhooks
from app.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan: startup and shutdown hooks."""
    yield


app = FastAPI(
    title="NicheVoice API",
    description="SaaS platform for multilingual text-to-speech with voice cloning and design.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router)
app.include_router(voices.router)
app.include_router(jobs.router)
app.include_router(audio.router)
app.include_router(billing.router)
app.include_router(webhooks.router)


@app.get("/api/health")
async def health():
    """Health check endpoint."""
    return {"status": "ok", "service": "nichevoice-api"}
