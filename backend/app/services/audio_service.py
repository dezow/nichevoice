"""
app/services/audio_service.py
─────────────────────────────
Audio file management: upload, trim, convert, effects, cleanup.
Uses functions from shared/ffmpeg_utils.py.
"""
import sys
import time
import uuid
from pathlib import Path

from fastapi import UploadFile

# Ensure the shared module is importable
_project_root = str(Path(__file__).resolve().parent.parent.parent.parent)
if _project_root not in sys.path:
    sys.path.insert(0, _project_root)

from shared.ffmpeg_utils import (
    apply_effects as _ffmpeg_apply_effects,
    convert_audio as _ffmpeg_convert_audio,
    get_duration,
    trim_audio as _ffmpeg_trim_audio,
)


async def save_upload(
    file: UploadFile,
    upload_dir: Path,
) -> tuple[str, str, Path]:
    """
    Save an uploaded file to disk.
    Returns (file_id, extension, saved_path).
    """
    upload_dir.mkdir(parents=True, exist_ok=True)

    file_id = uuid.uuid4().hex
    original_name = file.filename or "upload.wav"
    ext = Path(original_name).suffix.lower() or ".wav"
    dest = upload_dir / f"{file_id}{ext}"

    content = await file.read()
    dest.write_bytes(content)

    return file_id, ext, dest


def trim_audio(
    file_id: str,
    src_ext: str,
    start: float,
    end: float,
    out_format: str,
    upload_dir: Path,
    output_dir: Path,
) -> dict:
    """Trim an uploaded audio file and return result metadata."""
    output_dir.mkdir(parents=True, exist_ok=True)

    src_path = upload_dir / f"{file_id}{src_ext}"
    if not src_path.exists():
        raise FileNotFoundError(f"Source file not found: {file_id}{src_ext}")

    out_ext = f".{out_format}" if out_format else src_ext
    out_id = uuid.uuid4().hex
    out_path = output_dir / f"{out_id}{out_ext}"

    _ffmpeg_trim_audio(src_path, out_path, start, end, out_format)

    duration = get_duration(out_path)
    return {
        "file_id": out_id,
        "format": out_format or src_ext.lstrip("."),
        "duration": round(duration, 2),
        "size_bytes": out_path.stat().st_size,
    }


def convert_audio(
    file_id: str,
    src_ext: str,
    out_format: str,
    bitrate: str,
    gain_db: float,
    upload_dir: Path,
    output_dir: Path,
) -> dict:
    """Convert an uploaded audio file to a different format."""
    output_dir.mkdir(parents=True, exist_ok=True)

    src_path = upload_dir / f"{file_id}{src_ext}"
    if not src_path.exists():
        raise FileNotFoundError(f"Source file not found: {file_id}{src_ext}")

    out_id = uuid.uuid4().hex
    out_path = output_dir / f"{out_id}.{out_format}"

    _ffmpeg_convert_audio(src_path, out_path, out_format, bitrate, gain_db)

    duration = get_duration(out_path)
    return {
        "file_id": out_id,
        "format": out_format,
        "duration": round(duration, 2),
        "size_bytes": out_path.stat().st_size,
    }


def apply_effects(
    file_id: str,
    src_ext: str,
    reverb: bool,
    eq_bass: float,
    eq_mid: float,
    eq_treble: float,
    normalize: bool,
    upload_dir: Path,
    output_dir: Path,
) -> dict:
    """Apply audio effects to an uploaded file."""
    output_dir.mkdir(parents=True, exist_ok=True)

    src_path = upload_dir / f"{file_id}{src_ext}"
    if not src_path.exists():
        raise FileNotFoundError(f"Source file not found: {file_id}{src_ext}")

    out_id = uuid.uuid4().hex
    out_path = output_dir / f"{out_id}{src_ext}"

    _ffmpeg_apply_effects(
        src_path, out_path,
        reverb=reverb,
        eq_bass_db=eq_bass,
        eq_mid_db=eq_mid,
        eq_treble_db=eq_treble,
        normalize=normalize,
    )

    duration = get_duration(out_path)
    return {
        "file_id": out_id,
        "format": src_ext.lstrip("."),
        "duration": round(duration, 2),
        "size_bytes": out_path.stat().st_size,
    }


def cleanup_old_files(
    upload_dir: Path,
    output_dir: Path,
    max_age: int = 3600,
) -> int:
    """
    Delete files older than max_age seconds from upload and output dirs.
    Returns the number of files deleted.
    """
    now = time.time()
    deleted = 0

    for directory in (upload_dir, output_dir):
        if not directory.exists():
            continue
        for f in directory.iterdir():
            if f.is_file() and (now - f.stat().st_mtime) > max_age:
                f.unlink(missing_ok=True)
                deleted += 1

    return deleted
