"""
app/api/audio.py
────────────────
Audio playground endpoints: upload, trim, convert, effects, download, preview.
No authentication required.
"""
import mimetypes
import os
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile, status
from fastapi.responses import FileResponse, StreamingResponse

from app.config import settings
from app.services.audio_service import (
    apply_effects,
    cleanup_old_files,
    convert_audio,
    save_upload,
    trim_audio,
)

router = APIRouter(prefix="/api/audio", tags=["audio"])

UPLOAD_DIR = Path(settings.STORAGE_ROOT) / "audio_playground" / "uploads"
OUTPUT_DIR = Path(settings.STORAGE_ROOT) / "audio_playground" / "output"


@router.post("/upload")
async def upload_audio(file: UploadFile = File(...)):
    """Upload an audio file for processing in the playground."""
    # Validate file extension
    filename = file.filename or "upload.wav"
    ext = Path(filename).suffix.lower()
    allowed = {".mp3", ".wav", ".flac", ".aac", ".ogg", ".m4a", ".opus"}
    if ext not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported format: {ext}. Allowed: {', '.join(sorted(allowed))}",
        )

    file_id, saved_ext, path = await save_upload(file, UPLOAD_DIR)

    # Clean up old files periodically
    cleanup_old_files(UPLOAD_DIR, OUTPUT_DIR)

    return {
        "file_id": file_id,
        "ext": saved_ext,
        "filename": filename,
        "size_bytes": path.stat().st_size,
    }


@router.post("/trim")
async def trim_audio_endpoint(
    file_id: str = Form(...),
    src_ext: str = Form(...),
    start: float = Form(0.0),
    end: float = Form(-1.0),
    out_format: str = Form(""),
):
    """Trim an uploaded audio file to the specified time range."""
    try:
        result = trim_audio(
            file_id, src_ext, start, end, out_format, UPLOAD_DIR, OUTPUT_DIR
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )
    return result


@router.post("/convert")
async def convert_audio_endpoint(
    file_id: str = Form(...),
    src_ext: str = Form(...),
    out_format: str = Form("mp3"),
    bitrate: str = Form("192k"),
    gain_db: float = Form(0.0),
):
    """Convert an uploaded audio file to a different format."""
    try:
        result = convert_audio(
            file_id, src_ext, out_format, bitrate, gain_db, UPLOAD_DIR, OUTPUT_DIR
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )
    return result


@router.post("/effects")
async def apply_effects_endpoint(
    file_id: str = Form(...),
    src_ext: str = Form(...),
    reverb: bool = Form(False),
    eq_bass_db: float = Form(0.0),
    eq_mid_db: float = Form(0.0),
    eq_treble_db: float = Form(0.0),
    normalize: bool = Form(False),
):
    """Apply audio effects (EQ, reverb, normalization) to an uploaded file."""
    try:
        result = apply_effects(
            file_id,
            src_ext,
            reverb=reverb,
            eq_bass=eq_bass_db,
            eq_mid=eq_mid_db,
            eq_treble=eq_treble_db,
            normalize=normalize,
            upload_dir=UPLOAD_DIR,
            output_dir=OUTPUT_DIR,
        )
    except FileNotFoundError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e)
        )
    return result


@router.get("/download/{file_id}")
async def download_file(file_id: str):
    """Download a processed audio file by its file_id."""
    # Search in both upload and output directories
    for directory in (OUTPUT_DIR, UPLOAD_DIR):
        if not directory.exists():
            continue
        for f in directory.iterdir():
            if f.stem == file_id and f.is_file():
                media_type = mimetypes.guess_type(str(f))[0] or "application/octet-stream"
                return FileResponse(
                    path=str(f),
                    media_type=media_type,
                    filename=f.name,
                )

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"File not found: {file_id}",
    )


@router.get("/preview/{file_id}")
async def preview_file(file_id: str, request: Request):
    """
    Stream an audio file with HTTP Range request support for
    in-browser playback and seeking.
    """
    # Find the file
    file_path: Path | None = None
    for directory in (OUTPUT_DIR, UPLOAD_DIR):
        if not directory.exists():
            continue
        for f in directory.iterdir():
            if f.stem == file_id and f.is_file():
                file_path = f
                break
        if file_path:
            break

    if file_path is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"File not found: {file_id}",
        )

    file_size = file_path.stat().st_size
    media_type = mimetypes.guess_type(str(file_path))[0] or "audio/mpeg"

    # Handle Range header for streaming
    range_header = request.headers.get("range")

    if range_header:
        # Parse range header: "bytes=start-end"
        range_spec = range_header.replace("bytes=", "")
        parts = range_spec.split("-")
        start = int(parts[0]) if parts[0] else 0
        end = int(parts[1]) if parts[1] else file_size - 1

        if start >= file_size:
            raise HTTPException(
                status_code=status.HTTP_416_REQUESTED_RANGE_NOT_SATISFIABLE,
                detail="Range not satisfiable",
            )

        end = min(end, file_size - 1)
        content_length = end - start + 1

        def iter_file():
            with open(file_path, "rb") as f:
                f.seek(start)
                remaining = content_length
                while remaining > 0:
                    chunk_size = min(8192, remaining)
                    data = f.read(chunk_size)
                    if not data:
                        break
                    remaining -= len(data)
                    yield data

        return StreamingResponse(
            iter_file(),
            status_code=206,
            media_type=media_type,
            headers={
                "Content-Range": f"bytes {start}-{end}/{file_size}",
                "Accept-Ranges": "bytes",
                "Content-Length": str(content_length),
            },
        )

    # No range header: stream the entire file
    def iter_full_file():
        with open(file_path, "rb") as f:
            while True:
                chunk = f.read(8192)
                if not chunk:
                    break
                yield chunk

    return StreamingResponse(
        iter_full_file(),
        media_type=media_type,
        headers={
            "Accept-Ranges": "bytes",
            "Content-Length": str(file_size),
        },
    )
