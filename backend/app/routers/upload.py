import uuid
import time
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.logging_config import logger
from app.models.dataset import Dataset
from app.schemas.dataset import DatasetUploadResponse
from app.utils.file_validator import validate_text_file, sanitize_filename, inspect_text_file

router = APIRouter(prefix="/upload", tags=["Upload"])


@router.post("", response_model=DatasetUploadResponse)
async def upload_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Accepts .txt text dataset upload, validates format and size,
    saves it securely into the local uploads directory, and registers metadata in SQLite.
    """
    # 1. Validate file format and size limits
    file_size = await validate_text_file(file)

    # 2. Sanitize filename and generate unique dataset identifier
    orig_filename = file.filename or "dataset.txt"
    safe_name = sanitize_filename(orig_filename)
    ts = int(time.time())
    unique_suffix = uuid.uuid4().hex[:6]
    dataset_id = f"dataset_{ts}_{unique_suffix}"
    stored_filename = f"{dataset_id}_{safe_name}"

    # 3. Save locally in uploads directory
    upload_dir = settings.get_upload_path()
    local_path = upload_dir / stored_filename

    try:
        with open(local_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
    except Exception as e:
        logger.error(f"Failed to save uploaded file locally: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to write uploaded file to disk.")

    # 4. Count lines and approximate words
    inspect_data = inspect_text_file(local_path)

    # 5. Record metadata in SQLite
    new_dataset = Dataset(
        dataset_id=dataset_id,
        filename=stored_filename,
        original_filename=orig_filename,
        local_path=str(local_path),
        hdfs_path=None,  # Uploaded to HDFS in next step
        file_size=file_size,
        file_type="text/plain",
        line_count=inspect_data.get("line_count", 0),
        status="uploaded"
    )
    db.add(new_dataset)
    db.commit()
    db.refresh(new_dataset)

    logger.info(f"Dataset {dataset_id} ({orig_filename}) uploaded successfully.")

    return DatasetUploadResponse(
        success=True,
        message="Dataset uploaded successfully",
        dataset=new_dataset.to_dict()
    )
