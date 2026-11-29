import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from app.core.database import get_db
from app.models.job import Job
from app.models.word_frequency import WordFrequency
from app.schemas.analytics import (
    AnalyticsOverview, 
    WordFrequencyAnalysis, 
    ProcessingActivityResponse, 
    DistributionResponse,
    TopWordsResponse,
    WordItem,
)
from app.services.job_service import job_service
from app.services.analytics_service import analytics_service

router = APIRouter(prefix="/analytics", tags=["Analytics"])


@router.get("/overview", response_model=AnalyticsOverview)
def get_analytics_overview(db: Session = Depends(get_db)):
    """
    Calculates actual platform metrics across all stored jobs in SQLite.
    Zero fabricated numbers.
    """
    total_jobs = db.query(Job).count()
    completed_jobs = db.query(Job).filter(Job.status == "COMPLETED").count()
    failed_jobs = db.query(Job).filter(Job.status == "FAILED").count()
    running_jobs = db.query(Job).filter(Job.status == "RUNNING").count()
    queued_jobs = db.query(Job).filter(Job.status == "QUEUED").count()

    total_words = db.query(func.sum(Job.total_words)).filter(Job.status == "COMPLETED").scalar() or 0
    # Distinct unique words across all completed jobs in the platform
    unique_words = (
        db.query(func.count(func.distinct(WordFrequency.word)))
        .join(Job, WordFrequency.job_id == Job.job_id)
        .filter(Job.status == "COMPLETED")
        .scalar() or 0
    )

    success_rate = round((completed_jobs / total_jobs) * 100, 1) if total_jobs > 0 else 0.0

    return AnalyticsOverview(
        success=True,
        total_files_processed=completed_jobs,
        total_words_processed=int(total_words),
        unique_words=int(unique_words),
        successful_jobs=completed_jobs,
        failed_jobs=failed_jobs,
        running_jobs=running_jobs,
        queued_jobs=queued_jobs,
        success_rate=success_rate,
    )


@router.get("/top-words", response_model=TopWordsResponse)
def get_top_words(
    limit: int = Query(10, ge=1, le=100, description="Max word frequency items"),
    db: Session = Depends(get_db),
):
    """
    Returns the top most frequent words aggregated across all COMPLETED jobs in SQLite.
    Zero synthetic or hardcoded data.
    """
    rows = (
        db.query(
            WordFrequency.word,
            func.sum(WordFrequency.frequency).label("total_freq")
        )
        .join(Job, WordFrequency.job_id == Job.job_id)
        .filter(Job.status == "COMPLETED")
        .group_by(WordFrequency.word)
        .order_by(desc("total_freq"))
        .limit(limit)
        .all()
    )

    total_words = db.query(func.sum(Job.total_words)).filter(Job.status == "COMPLETED").scalar() or 0
    unique_words = (
        db.query(func.count(func.distinct(WordFrequency.word)))
        .join(Job, WordFrequency.job_id == Job.job_id)
        .filter(Job.status == "COMPLETED")
        .scalar() or 0
    )

    words = []
    for rank, (w, freq) in enumerate(rows, start=1):
        pct = round((freq / total_words) * 100, 2) if total_words > 0 else 0.0
        words.append(WordItem(rank=rank, word=w, frequency=int(freq), percentage=pct))

    return TopWordsResponse(
        success=True,
        total_words=int(total_words),
        unique_words=int(unique_words),
        words=words,
    )


@router.get("/word-frequency/{job_id}", response_model=WordFrequencyAnalysis)
def get_word_frequency(
    job_id: str,
    limit: Optional[int] = Query(None, description="Max word frequency items"),
    db: Session = Depends(get_db),
):
    """
    Returns complete word frequency statistics and rankings for a given job,
    or aggregated across all completed jobs when job_id == 'all'.
    """
    if job_id.lower() == "all":
        # Aggregate across all completed jobs
        rows = (
            db.query(
                WordFrequency.word,
                func.sum(WordFrequency.frequency).label("total_freq")
            )
            .join(Job, WordFrequency.job_id == Job.job_id)
            .filter(Job.status == "COMPLETED")
            .group_by(WordFrequency.word)
            .order_by(desc("total_freq"))
        )
        if limit and limit > 0:
            rows = rows.limit(limit)
        results = rows.all()

        total_words = db.query(func.sum(Job.total_words)).filter(Job.status == "COMPLETED").scalar() or 0
        word_dicts = []
        for rank, (w, freq) in enumerate(results, start=1):
            pct = round((freq / total_words) * 100, 2) if total_words > 0 else 0.0
            word_dicts.append({
                "rank": rank,
                "word": w,
                "frequency": int(freq),
                "percentage": pct,
            })
        summary = analytics_service.compute_summary_statistics(word_dicts)

        return WordFrequencyAnalysis(
            success=True,
            job_id="all",
            dataset_name="All Processed Datasets (Aggregate)",
            total_words=summary["total_words"],
            unique_words=summary["unique_words"],
            most_frequent_word=summary["most_frequent_word"],
            most_frequent_count=summary["most_frequent_count"],
            least_frequent_word=summary["least_frequent_word"],
            least_frequent_count=summary["least_frequent_count"],
            average_word_length=summary["average_word_length"],
            vocabulary_diversity_percentage=summary["vocabulary_diversity_percentage"],
            top_10=summary["top_10"],
            top_25=summary["top_25"],
            top_50=summary["top_50"],
            words=word_dicts,
        )

    job = job_service.get_job_by_id(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found.")

    words = job_service.get_job_word_frequencies(db, job_id, limit=limit)
    word_dicts = [w.to_dict() for w in words]
    summary = analytics_service.compute_summary_statistics(word_dicts)

    return WordFrequencyAnalysis(
        success=True,
        job_id=job.job_id,
        dataset_name=job.dataset_name,
        total_words=summary["total_words"],
        unique_words=summary["unique_words"],
        most_frequent_word=summary["most_frequent_word"],
        most_frequent_count=summary["most_frequent_count"],
        least_frequent_word=summary["least_frequent_word"],
        least_frequent_count=summary["least_frequent_count"],
        average_word_length=summary["average_word_length"],
        vocabulary_diversity_percentage=summary["vocabulary_diversity_percentage"],
        top_10=summary["top_10"],
        top_25=summary["top_25"],
        top_50=summary["top_50"],
        words=word_dicts,
    )



@router.get("/processing-activity", response_model=ProcessingActivityResponse)
def get_processing_activity(
    range_param: str = Query("7 Days", alias="range", description="Time range: 7 Days, 30 Days, or 90 Days"),
    db: Session = Depends(get_db),
):
    """
    Returns daily word processing activity grouped by date from actual jobs.
    """
    now = datetime.datetime.utcnow()
    days = 7
    if "30" in range_param:
        days = 30
    elif "90" in range_param:
        days = 90

    cutoff = now - datetime.timedelta(days=days)
    jobs = (
        db.query(Job)
        .filter(Job.status == "COMPLETED", Job.completed_at >= cutoff)
        .order_by(Job.completed_at)
        .all()
    )

    # Group by date
    daily_map = {}
    for i in range(days):
        d = (now - datetime.timedelta(days=days - 1 - i)).strftime("%b %d")
        daily_map[d] = 0

    for j in jobs:
        if j.completed_at:
            d_str = j.completed_at.strftime("%b %d")
            daily_map[d_str] = daily_map.get(d_str, 0) + j.total_words

    data = [{"date": k, "words": v} for k, v in daily_map.items()]

    return ProcessingActivityResponse(
        success=True,
        range=range_param,
        data=data,
    )


@router.get("/distribution", response_model=DistributionResponse)
def get_processing_distribution(db: Session = Depends(get_db)):
    """
    Returns exact percentage distribution of Successful, Failed, and Running jobs.
    """
    total = db.query(Job).count()
    successful = db.query(Job).filter(Job.status == "COMPLETED").count()
    failed = db.query(Job).filter(Job.status == "FAILED").count()
    running = db.query(Job).filter(Job.status == "RUNNING").count()

    def calc_pct(count: int) -> float:
        return round((count / total) * 100, 1) if total > 0 else 0.0

    items = [
        {"name": "Successful", "count": successful, "percentage": calc_pct(successful), "color": "#10B981"},
        {"name": "Failed", "count": failed, "percentage": calc_pct(failed), "color": "#EF4444"},
        {"name": "Running", "count": running, "percentage": calc_pct(running), "color": "#06B6D4"},
    ]

    return DistributionResponse(
        success=True,
        total_jobs=total,
        distribution=items,
    )


@router.get("/word-frequency/{job_id}/export")
def export_word_frequency_csv(job_id: str, db: Session = Depends(get_db)):
    """
    Generates and downloads a real CSV file containing the parsed MapReduce word frequency results.
    Supports job_id='all' for aggregate dataset export.
    """
    if job_id.lower() == "all":
        rows = (
            db.query(
                WordFrequency.word,
                func.sum(WordFrequency.frequency).label("total_freq")
            )
            .join(Job, WordFrequency.job_id == Job.job_id)
            .filter(Job.status == "COMPLETED")
            .group_by(WordFrequency.word)
            .order_by(desc("total_freq"))
            .all()
        )
        total_words = db.query(func.sum(Job.total_words)).filter(Job.status == "COMPLETED").scalar() or 0
        word_dicts = []
        for rank, (w, freq) in enumerate(rows, start=1):
            pct = round((freq / total_words) * 100, 2) if total_words > 0 else 0.0
            word_dicts.append({
                "rank": rank,
                "word": w,
                "frequency": int(freq),
                "percentage": pct,
            })
        csv_content = analytics_service.generate_csv(word_dicts)
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={
                "Content-Disposition": 'attachment; filename="all_jobs_aggregate_word_frequency.csv"'
            },
        )

    job = job_service.get_job_by_id(db, job_id)
    if not job:
        raise HTTPException(status_code=404, detail=f"Job {job_id} not found.")

    words = job_service.get_job_word_frequencies(db, job_id)
    word_dicts = [w.to_dict() for w in words]
    csv_content = analytics_service.generate_csv(word_dicts)

    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="{job_id}_word_frequency.csv"'
        },
    )
