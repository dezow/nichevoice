"""
shared/constants.py
───────────────────
Languages, speakers, pricing, and limits shared across backend and worker.
"""

# ── Supported languages ──────────────────────────────────────────────────────

SUPPORTED_LANGUAGES = {
    "French":     {"code": "fr", "flag": "🇫🇷", "label_native": "Français"},
    "English":    {"code": "en", "flag": "🇬🇧", "label_native": "English"},
    "Italian":    {"code": "it", "flag": "🇮🇹", "label_native": "Italiano"},
    "Spanish":    {"code": "es", "flag": "🇪🇸", "label_native": "Español"},
    "German":     {"code": "de", "flag": "🇩🇪", "label_native": "Deutsch"},
    "Portuguese": {"code": "pt", "flag": "🇵🇹", "label_native": "Português"},
    "Russian":    {"code": "ru", "flag": "🇷🇺", "label_native": "Русский"},
    "Japanese":   {"code": "ja", "flag": "🇯🇵", "label_native": "日本語"},
    "Korean":     {"code": "ko", "flag": "🇰🇷", "label_native": "한국어"},
    "Arabic":     {"code": "ar", "flag": "🇸🇦", "label_native": "العربية"},
    "Chinese":    {"code": "zh", "flag": "🇨🇳", "label_native": "中文"},
}

LANGUAGE_NAMES = list(SUPPORTED_LANGUAGES.keys())

# ── Voice design speakers (Qwen3 CustomVoice built-in) ───────────────────────

VOICE_PRESETS = {
    "aiden":    {"gender": "male",   "origin": "English",  "description": "Sunny American male, clear midrange"},
    "ryan":     {"gender": "male",   "origin": "English",  "description": "Dynamic male, strong rhythmic drive"},
    "dylan":    {"gender": "male",   "origin": "Chinese",  "description": "Youthful male, clear and natural"},
    "eric":     {"gender": "male",   "origin": "Chinese",  "description": "Lively male, slightly husky"},
    "uncle_fu": {"gender": "male",   "origin": "Chinese",  "description": "Seasoned male, low mellow timbre"},
    "serena":   {"gender": "female", "origin": "Chinese",  "description": "Warm, gentle young female"},
    "vivian":   {"gender": "female", "origin": "Chinese",  "description": "Bright, slightly edgy young female"},
    "ono_anna": {"gender": "female", "origin": "Japanese", "description": "Playful female, light and nimble"},
    "sohee":    {"gender": "female", "origin": "Korean",   "description": "Warm female, rich emotion"},
}

VALID_SPEAKERS = list(VOICE_PRESETS.keys())

# ── Pricing & credits ────────────────────────────────────────────────────────

PLANS = {
    "free":    {"price_usd": 0,     "credits_monthly": 5_000,   "voice_cloning": False, "cloning_mode": None,      "api_access": False},
    "starter": {"price_usd": 2.50,  "credits_monthly": 30_000,  "voice_cloning": True,  "cloning_mode": "xvector", "api_access": False},
    "creator": {"price_usd": 5.50,  "credits_monthly": 100_000, "voice_cloning": True,  "cloning_mode": "icl",     "api_access": False},
    "pro":     {"price_usd": 49.00, "credits_monthly": 500_000, "voice_cloning": True,  "cloning_mode": "icl",     "api_access": True},
}

CREDIT_PACKS = {
    "pack_10k":  {"credits": 10_000,    "price_usd": 1.00},
    "pack_50k":  {"credits": 50_000,    "price_usd": 4.00},
    "pack_200k": {"credits": 200_000,   "price_usd": 14.00},
    "pack_1m":   {"credits": 1_000_000, "price_usd": 60.00},
}

# Credit costs per operation
CREDIT_COST_PER_CHAR = 1
CREDIT_COST_CLONE_VOICE = 1_000
CREDIT_COST_DESIGN_VOICE = 500

# ── TTS limits ────────────────────────────────────────────────────────────────

MAX_TEXT_LENGTH = 5_000          # max characters per generation request
MAX_REF_AUDIO_SECONDS = 30      # max reference audio duration
MIN_REF_AUDIO_SECONDS = 3       # min reference audio duration
MAX_CHARS_PER_CHUNK = 120       # anti-hallucination: split text into chunks

# ── Audio playground ─────────────────────────────────────────────────────────

AUDIO_EXTENSIONS = {".mp3", ".wav", ".flac", ".aac", ".ogg", ".m4a", ".opus"}
MAX_UPLOAD_SIZE_MB = 50
UPLOAD_CLEANUP_SECONDS = 3600   # auto-delete uploads after 1 hour
