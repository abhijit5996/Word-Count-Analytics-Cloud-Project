from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.core.logging_config import logger
from app.models.dataset import Dataset
from app.schemas.job import JobSubmitRequest, JobSubmitResponse
from app.services.hdfs_service import hdfs_service
from app.services.mapreduce_service import mapreduce_service

router = APIRouter(prefix="/process", tags=["MapReduce Processing"])


@router.post("", response_model=JobSubmitResponse)
async def submit_processing_job(
    request: JobSubmitRequest,
    db: Session = Depends(get_db)
):
    """
    Submits a dataset for distributed MapReduce WordCount execution on Apache Hadoop / YARN.
    
    1. Validates dataset exists.
    2. Staging to HDFS if not already staged.
    3. Generates unique job ID.
    4. Creates HDFS output directory.
    5. Dispatches non-blocking MapReduce execution.
    """
    dataset_id = request.dataset_id
    dataset = db.query(Dataset).filter(Dataset.dataset_id == dataset_id).first()
    if not dataset:
        raise HTTPException(
            status_code=404,
            detail=f"Dataset {dataset_id} not found."
        )

    # Auto-stage to HDFS if not already done
    if not dataset.hdfs_path:
        local_file = Path(dataset.local_path)
        if not local_file.is_file():
            raise HTTPException(
                status_code=404,
                detail=f"Local dataset file missing: {dataset.local_path}"
            )

        hdfs_target = f"{settings.HDFS_INPUT_DIR.rstrip('/')}/{dataset.filename}"
        success, err = await hdfs_service.upload_file(local_file, hdfs_target)
        if not success:
            raise HTTPException(
                status_code=502,
                detail=f"Failed to stage dataset to HDFS before processing: {err}"
            )
        dataset.hdfs_path = hdfs_target
        dataset.status = "hdfs_staged"
        db.commit()

    # Submit the MapReduce streaming job
    try:
        job = await mapreduce_service.submit_job(dataset=dataset, db=db)
    except Exception as e:
        logger.error(f"Failed to submit MapReduce job: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Job submission error: {str(e)}")

    return JobSubmitResponse(
        success=True,
        message="MapReduce job submitted",
        job={
            "job_id": job.job_id,
            "dataset_id": job.dataset_id,
            "status": job.status,
            "hdfs_output_path": job.hdfs_output_path,
        }
    )
