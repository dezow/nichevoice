"""
worker/engine/model_manager.py
──────────────────────────────
Singleton that manages GPU model loading.

Only ONE Qwen3 TTS model is kept in VRAM at a time (~8 GB each).
When the requested model type differs from the loaded one, the old
model is unloaded and GPU memory is freed before loading the new one.
"""
from __future__ import annotations

import gc
import os

import torch


class ModelManager:
    """Singleton — keeps ONE Qwen3 model in VRAM at a time.

    Swaps between ``base`` (voice cloning) and ``customvoice`` (voice design)
    on demand.
    """

    _instance: ModelManager | None = None
    _current_type: str | None = None
    _model = None

    MODEL_IDS: dict[str, str] = {
        "base": os.getenv(
            "QWEN_BASE_MODEL", "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
        ),
        "customvoice": os.getenv(
            "QWEN_CUSTOMVOICE_MODEL", "Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice"
        ),
    }

    def __new__(cls) -> ModelManager:
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def get_model(self, model_type: str):
        """Return the requested model, loading / swapping as needed."""
        if model_type not in self.MODEL_IDS:
            raise ValueError(
                f"Unknown model type: {model_type!r}. "
                f"Expected one of {list(self.MODEL_IDS)}"
            )

        if self._current_type == model_type and self._model is not None:
            return self._model

        # Different model requested — unload the current one first
        self._unload()

        # Ensure HuggingFace cache and tokenizer settings
        os.environ.setdefault(
            "HF_HOME",
            os.getenv(
                "HF_HOME",
                "/media/adam/ssd1to/ai_models_cache/huggingface",
            ),
        )
        os.environ["TOKENIZERS_PARALLELISM"] = "false"

        from qwen_tts import Qwen3TTSModel

        model_id = self.MODEL_IDS[model_type]
        print(
            f"[model-manager] Loading {model_type}: {model_id}",
            flush=True,
        )

        self._model = Qwen3TTSModel.from_pretrained(
            model_id,
            device_map="cuda:0" if torch.cuda.is_available() else "cpu",
            dtype=torch.bfloat16,
        )
        self._current_type = model_type

        print(
            f"[model-manager] {model_type} loaded successfully",
            flush=True,
        )
        return self._model

    # ------------------------------------------------------------------
    # Internal
    # ------------------------------------------------------------------

    def _unload(self) -> None:
        """Release the current model and free GPU memory."""
        if self._model is not None:
            print(
                f"[model-manager] Unloading {self._current_type}",
                flush=True,
            )
            del self._model
            self._model = None
            self._current_type = None
            gc.collect()
            if torch.cuda.is_available():
                torch.cuda.empty_cache()
