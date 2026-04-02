# NicheVoice — Claude Code Guide

## Project Overview
SaaS voice cloning & voice design platform targeting niche European/Asian languages.
50% cheaper than ElevenLabs. Local GPU processing (RTX 3090).

## Architecture
- **frontend/** — Next.js 14 (App Router) + TypeScript + Tailwind + shadcn/ui
- **backend/** — FastAPI (Python 3.10) + SQLAlchemy 2.0 + Alembic
- **worker/** — Celery 5 GPU worker (Redis broker) — runs Qwen3 TTS models
- **shared/** — Code shared between backend and worker

## Key Commands
```bash
# Backend
cd backend && uvicorn app.main:app --reload --port 8000

# Worker
cd worker && celery -A celery_app worker --concurrency=1 --loglevel=info

# Frontend
cd frontend && npm run dev

# Database migrations
cd backend && alembic upgrade head
cd backend && alembic revision --autogenerate -m "description"

# Docker (PostgreSQL + Redis)
docker-compose up -d postgres redis
```

## TTS Models
- Voice Cloning: `Qwen/Qwen3-TTS-12Hz-1.7B-Base` via `qwen_tts.Qwen3TTSModel`
- Voice Design: `Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice` via `qwen_tts.Qwen3TTSModel`
- Venv with models: `/media/adam/ssd1to/ClaudeCode_video-dub/.venv_qwen_tts/`
- ~8GB VRAM each, only one loaded at a time (ModelManager singleton)

## Constraints
- All files on /media/adam/ssd1to/ — never download to OS disk
- Models cache: /media/adam/ssd1to/ai_models_cache/
- ClaudeCode_video-dub/ is READ-ONLY reference code
- Single GPU worker (concurrency=1)
- Python 3.10 for TTS compatibility

## Code Style
- Backend: Python, type hints, async/await
- Frontend: TypeScript strict, functional React components
- No unnecessary abstractions — keep it simple
