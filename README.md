# NicheVoice

**Voice Cloning & Voice Design SaaS for Niche Languages**

Professional voice cloning and voice design platform targeting underserved European and Asian language markets (French, Italian, Spanish, German, Portuguese, Japanese, Korean, and more). 50% cheaper than ElevenLabs.

## Architecture

```
frontend/   → Next.js 16 (TypeScript, Tailwind CSS, App Router)
backend/    → FastAPI (Python 3.10, SQLAlchemy, Alembic)
worker/     → Celery GPU worker (Qwen3 TTS models)
shared/     → Shared utilities (FFmpeg, constants)
```

## Features

- **Voice Cloning** — Clone any voice from a 3-30 second audio sample
- **Voice Design** — Create unique voices from text descriptions with 9 base speakers
- **Audio Playground** — Free audio editing tools (trim, convert, EQ, reverb, normalize)
- **11 Languages** — French, English, Italian, Spanish, German, Portuguese, Russian, Japanese, Korean, Arabic, Chinese
- **Credit System** — Pay-as-you-go with non-expiring credit packs
- **API Access** — REST API for Pro plan users

## Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- PostgreSQL 16
- Redis 7
- NVIDIA GPU with CUDA (for TTS worker)

### 1. Start infrastructure

```bash
docker-compose up -d postgres redis
```

### 2. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Copy and configure environment
cp ../.env.example ../.env
# Edit .env with your settings

# Run migrations
alembic upgrade head

# Start server
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
# Opens at http://localhost:3000
```

### 4. GPU Worker (when GPU is available)

```bash
cd worker
pip install -r requirements.txt

# Start worker (from project root)
cd ..
celery -A worker.celery_app worker -Q gpu --concurrency=1 --loglevel=info
```

### 5. Monitoring

```bash
# Celery Flower (task monitoring)
docker-compose up -d flower
# Opens at http://localhost:5555
```

## Pricing

| Plan | Price/mo | Credits/mo | Voice Cloning | API |
|------|----------|-----------|---------------|-----|
| Free | $0 | 5,000 | No | No |
| Starter | $2.50 | 30,000 | Instant | No |
| Creator | $5.50 | 100,000 | Professional | No |
| Pro | $49 | 500,000 | Priority | Yes |

Credit packs (non-expiring): $1/10k, $4/50k, $14/200k, $60/1M

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 16, TypeScript, Tailwind CSS, WaveSurfer.js |
| Backend | FastAPI, SQLAlchemy 2.0, Alembic, JWT |
| Database | PostgreSQL 16 |
| Queue | Redis 7 + Celery 5 |
| Payment | Stripe |
| TTS | Qwen3-TTS-12Hz-1.7B (Base + CustomVoice) |
| Audio | FFmpeg |

## Environment Variables

See `.env.example` for all required variables.

## Project Structure

```
nichevoice/
├── frontend/              # Next.js SPA
│   ├── src/app/           # Pages (App Router)
│   ├── src/components/    # React components
│   └── src/lib/           # API client, auth, utils
├── backend/               # FastAPI API
│   ├── app/api/           # Route handlers
│   ├── app/models/        # SQLAlchemy ORM
│   ├── app/schemas/       # Pydantic schemas
│   ├── app/services/      # Business logic
│   └── app/core/          # Security, dependencies
├── worker/                # Celery GPU worker
│   ├── tasks/             # Celery tasks
│   └── engine/            # TTS model wrappers
├── shared/                # Shared code
├── storage/               # File storage (gitignored)
├── docker-compose.yml     # PostgreSQL + Redis + Flower
└── .env.example           # Environment template
```
