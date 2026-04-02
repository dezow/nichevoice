"""
shared/ffmpeg_utils.py
──────────────────────
FFmpeg utility functions for audio processing.
Adapted from /ClaudeCode_video-dub/shared/ffmpeg_utils.py for SaaS use.
"""
import json
import shutil
import subprocess
from pathlib import Path

import static_ffmpeg

static_ffmpeg.add_paths()

FFMPEG_BIN = shutil.which("ffmpeg") or "ffmpeg"
FFPROBE_BIN = shutil.which("ffprobe") or "ffprobe"


def _run(cmd: list, timeout: int = 300) -> subprocess.CompletedProcess:
    """Run a command and raise on failure."""
    result = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg failed (exit {result.returncode}): {result.stderr[-500:]}")
    return result


def probe(path: Path) -> dict:
    """Get media file metadata via ffprobe."""
    result = subprocess.run(
        [FFPROBE_BIN, "-v", "quiet", "-print_format", "json",
         "-show_format", "-show_streams", str(path)],
        capture_output=True, text=True, timeout=30,
    )
    if result.returncode != 0:
        raise RuntimeError(f"ffprobe failed: {result.stderr}")
    return json.loads(result.stdout)


def get_duration(path: Path) -> float:
    """Get duration in seconds."""
    data = probe(path)
    return float(data["format"].get("duration", 0))


def get_sample_rate(path: Path) -> int:
    """Get audio sample rate."""
    data = probe(path)
    for stream in data.get("streams", []):
        if stream.get("codec_type") == "audio":
            return int(stream.get("sample_rate", 44100))
    return 44100


def trim_audio(src: Path, out: Path, start: float, end: float = -1,
               out_format: str = "") -> Path:
    """Trim audio file to [start, end] seconds."""
    args = [FFMPEG_BIN, "-y", "-i", str(src), "-ss", str(start)]
    if end > 0:
        args += ["-to", str(end)]
    args += ["-acodec", "copy" if not out_format else "pcm_s16le" if out_format == "wav" else "libmp3lame",
             str(out)]
    try:
        _run(args)
    except RuntimeError:
        # fallback: re-encode
        args2 = [FFMPEG_BIN, "-y", "-i", str(src), "-ss", str(start)]
        if end > 0:
            args2 += ["-to", str(end)]
        args2.append(str(out))
        _run(args2)
    return out


def convert_audio(src: Path, out: Path, out_format: str = "mp3",
                  bitrate: str = "192k", gain_db: float = 0.0) -> Path:
    """Convert audio format with optional bitrate and gain."""
    args = [FFMPEG_BIN, "-y", "-i", str(src)]
    if gain_db != 0.0:
        args += ["-af", f"volume={gain_db}dB"]
    if out_format == "mp3":
        args += ["-b:a", bitrate]
    elif out_format == "wav":
        args += ["-acodec", "pcm_s16le"]
    elif out_format == "flac":
        args += ["-compression_level", "8"]
    args.append(str(out))
    _run(args)
    return out


def extract_audio(src: Path, out: Path, out_format: str = "wav") -> Path:
    """Extract audio track from a video file."""
    args = [FFMPEG_BIN, "-y", "-i", str(src), "-vn"]
    if out_format == "wav":
        args += ["-acodec", "pcm_s16le"]
    elif out_format == "mp3":
        args += ["-b:a", "192k"]
    args.append(str(out))
    _run(args)
    return out


def apply_effects(src: Path, out: Path, reverb: bool = False,
                  eq_bass_db: float = 0.0, eq_mid_db: float = 0.0,
                  eq_treble_db: float = 0.0, normalize: bool = False) -> Path:
    """Apply audio effects using FFmpeg filters."""
    filters = []

    if eq_bass_db != 0.0:
        filters.append(f"equalizer=f=100:t=q:w=1:g={eq_bass_db}")
    if eq_mid_db != 0.0:
        filters.append(f"equalizer=f=1000:t=q:w=1:g={eq_mid_db}")
    if eq_treble_db != 0.0:
        filters.append(f"equalizer=f=8000:t=q:w=1:g={eq_treble_db}")

    if reverb:
        # Simple reverb simulation using aecho
        filters.append("aecho=0.8:0.9:40|60:0.4|0.3")

    if normalize:
        filters.append("loudnorm=I=-16:TP=-1.5:LRA=11")

    args = [FFMPEG_BIN, "-y", "-i", str(src)]
    if filters:
        args += ["-af", ",".join(filters)]
    args.append(str(out))
    _run(args)
    return out


def pad_audio(audio_path: Path, output_path: Path,
              pad_start: float = 0.5, pad_end: float = 0.5) -> Path:
    """Add silence at start and end of audio."""
    _run([
        FFMPEG_BIN, "-y", "-i", str(audio_path),
        "-af", f"adelay={int(pad_start * 1000)}|{int(pad_start * 1000)},apad=pad_dur={pad_end}",
        str(output_path),
    ])
    return output_path
