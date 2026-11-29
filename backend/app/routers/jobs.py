from pathlib import Path
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.schemas.job import JobListResponse, JobStatusResponse
from app.services.job_service import job_service

router = APIRouter(prefix="/jobs", tags=["Jobs"])


@router.get("", response_model=JobListResponse)
def list_jobs(
    page: int = Query(1, ge=1, description="Page number"),
    limit: int = Query(10, ge=1, le=100, description="Items per page"),
    status: Optional[str] = Query(None, description="Filter by status (COMPLETED, RUNNING, FAILED, QUEUED)"),
    search: Optional[str] = Query(None, description="Search by job ID or dataset name"),
    db: Session = Depends(get_db),
):
    """
    Returns paginated and searchable Hadoop processing history from SQLite.
    """
    total, jobs = job_service.list_jobs(
        db=db, page=page, limit=limit, status=status, search=search
    )
    return JobListResponse(
        success=True,
        total=total,
        page=page,
        limit=limit,
        jobs=[j.to_dict() for j in jobs],
    )


@router.get("/{job_id}")
def get_job_details(job_id: str, db: Session = Depends(get_db)):
    """
    Returns detailed execution telemetry for a specific Hadoop MapReduce job.
    """
    job = job_service.get_job_by_id(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found.")

    return {
        "success": True,
        "job": job.to_dict(),
    }


@router.get("/{job_id}/status", response_model=JobStatusResponse)
def get_job_status(job_id: str, db: Session = Depends(get_db)):
    """
    Polls the latest execution status of a running or completed job.
    """
    job = job_service.get_job_by_id(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found.")

    return JobStatusResponse(
        success=True,
        job_id=job.job_id,
        status=job.status,
        yarn_application_id=job.yarn_application_id,
        processing_time=job.processing_time,
        error_message=job.error_message,
    )


@router.get("/{job_id}/logs")
def get_job_logs(job_id: str, db: Session = Depends(get_db)):
    """
    Returns stdout/stderr execution logs captured during the Hadoop Streaming run.
    """
    job = job_service.get_job_by_id(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found.")

    logs = job_service.read_job_logs(job)
    return {
        "success": True,
        "job_id": job.job_id,
        "status": job.status,
        "logs": logs,
    }


@router.get("/{job_id}/result")
def get_job_result(
    job_id: str,
    limit: Optional[int] = Query(None, description="Max word items to return"),
    db: Session = Depends(get_db),
):
    """
    Returns the parsed MapReduce word-frequency records from the database.
    """
    job = job_service.get_job_by_id(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found.")

    frequencies = job_service.get_job_word_frequencies(db, job_id, limit=limit)
    return {
        "success": True,
        "job_id": job.job_id,
        "dataset_name": job.dataset_name,
        "total_words": job.total_words,
        "unique_words": job.unique_words,
        "count": len(frequencies),
        "results": [wf.to_dict() for wf in frequencies],
    }


@router.get("/{job_id}/download")
def download_raw_result(job_id: str, db: Session = Depends(get_db)):
    """
    Downloads the raw MapReduce output file as plain text.
    """
    job = job_service.get_job_by_id(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found.")

    # Check local cache first
    local_result = settings.get_results_path() / f"{job_id}_raw.txt"
    if local_result.is_file():
        content = local_result.read_text(encoding="utf-8", errors="replace")
    else:
        # Fallback: assemble from database
        words = job_service.get_job_word_frequencies(db, job_id)
        if not words:
            raise HTTPException(status_code=404, detail="No output results available for this job.")
        lines = [f"{w.word:<20} {w.frequency}" for w in words]
        content = "\n".join(lines)

    return PlainTextResponse(
        content=content,
        headers={
            "Content-Disposition": f'attachment; filename="{job_id}_wordcount_raw.txt"'
        },
    )


@router.post("/{job_id}/cancel")
async def cancel_job(job_id: str, db: Session = Depends(get_db)):
    """
    Terminates an active YARN application using its YARN Application ID.
    """
    success, msg = await job_service.cancel_job(db, job_id)
    if not success:
        raise HTTPException(status_code=400, detail=msg)
    return {
        "success": True,
        "message": msg,
        "job_id": job_id,
    }
