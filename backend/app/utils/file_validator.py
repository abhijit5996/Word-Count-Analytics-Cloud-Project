import re
from pathlib import Path
from fastapi import HTTPException, UploadFile
from app.core.config import settings


def sanitize_filename(filename: str) -> str:
    """
    Prevents path traversal and removes unsafe characters from user-supplied filenames.
    """
    if not filename:
        return "unnamed.txt"
    # Take only the base name (no paths)
    base = Path(filename).name
    # Keep only alphanumeric, underscores, hyphens, and dots
    clean = re.sub(r"[^\w\.\-]", "_", base)
    if not clean.endswith(".txt"):
        clean += ".txt"
    return clean


async def validate_text_file(upload_file: UploadFile) -> int:
    """
    Validates that the uploaded file:
    1. Has a .txt extension.
    2. Is not empty.
    3. Does not exceed MAX_UPLOAD_SIZE_MB.
    
    Returns the file size in bytes.
    """
    filename = upload_file.filename or ""
    if not filename.lower().endswith(".txt"):
        raise HTTPException(
            status_code=400,
            detail="Invalid file format. Only plain text (.txt) files are supported.",
        )

    # Read content to check size and non-emptiness
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    content = await upload_file.read()
    file_size = len(content)

    if file_size == 0:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty. Please provide a valid text dataset.",
        )

    if file_size > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"File exceeds maximum allowed upload size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    # Reset file pointer so caller can re-read or save
    await upload_file.seek(0)
    return file_size


def inspect_text_file(filepath: Path) -> dict:
    """
    Inspects a local text file and computes line count and approximate word count.
    """
    line_count = 0
    word_count = 0
    try:
        with open(filepath, "r", encoding="utf-8", errors="replace") as f:
            for line in f:
                line_count += 1
                word_count += len(line.split())
    except Exception:
        pass
    return {"line_count": line_count, "word_count": word_count}
