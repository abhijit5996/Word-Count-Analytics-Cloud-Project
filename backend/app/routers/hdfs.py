from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.logging_config import logger
from app.models.dataset import Dataset
from app.schemas.dataset import HDFSUploadResponse
from app.services.hdfs_service import hdfs_service

router = APIRouter(prefix="/hdfs", tags=["HDFS"])


@router.post("/upload/{dataset_id}", response_model=HDFSUploadResponse)
async def upload_to_hdfs(dataset_id: str, db: Session = Depends(get_db)):
    """
    Stages a locally uploaded dataset into the configured HDFS input directory.
    Default HDFS target: /user/abhijit/wordcount/input/<dataset_filename>
    """
    dataset = db.query(Dataset).filter(Dataset.dataset_id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail=f"Dataset {dataset_id} not found.")

    local_file = Path(dataset.local_path)
    if not local_file.is_file():
        raise HTTPException(
            status_code=404,
            detail=f"Local dataset file missing on server: {dataset.local_path}"
        )

    # Construct clean HDFS destination path
    hdfs_dest = f"{settings.HDFS_INPUT_DIR.rstrip('/')}/{dataset.filename}"

    # Perform HDFS upload via CLI
    success, err = await hdfs_service.upload_file(
        local_path=local_file,
        hdfs_dest_path=hdfs_dest,
        overwrite=False
    )

    if not success:
        dataset.status = "failed"
        db.commit()
        raise HTTPException(
            status_code=502,
            detail=f"HDFS upload failed: {err}"
        )

    # Update dataset record with confirmed HDFS path
    dataset.hdfs_path = hdfs_dest
    dataset.status = "hdfs_staged"
    db.commit()

    return HDFSUploadResponse(
        success=True,
        message="File uploaded to HDFS",
        dataset_id=dataset.dataset_id,
        hdfs_path=hdfs_dest
    )


@router.get("/files")
async def list_hdfs_files(dir_path: str = Query(None, description="HDFS directory to list")):
    """
    Lists files in HDFS directory. Defaults to configured input directory.
    """
    target = dir_path or settings.HDFS_INPUT_DIR
    files = await hdfs_service.list_files(target)
    return {
        "success": True,
        "directory": target,
        "count": len(files),
        "files": files
    }


@router.get("/storage")
async def get_hdfs_storage():
    """
    Retrieves actual HDFS filesystem capacity and usage overview.
    """
    storage_info = await hdfs_service.get_storage_overview()
    return {
        "success": True,
        "storage": storage_info
    }
