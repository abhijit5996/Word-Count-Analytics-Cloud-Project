from typing import List, Optional, Tuple
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc
from app.models.job import Job
from app.models.word_frequency import WordFrequency
from app.core.config import settings
from app.core.logging_config import logger
from app.utils.command_executor import execute_command


class JobService:
    """
    Manages Job records, queries, logs, and cancellation in SQLite.
    """

    def get_job_by_id(self, db: Session, job_id: str) -> Optional[Job]:
        """Queries a job by unique job_id."""
        return db.query(Job).filter(Job.job_id == job_id).first()

    def list_jobs(
        self,
        db: Session,
        page: int = 1,
        limit: int = 10,
        status: Optional[str] = None,
        search: Optional[str] = None,
    ) -> Tuple[int, List[Job]]:
        """
        Lists jobs with pagination, status filtering, and search matching job_id or dataset_name.
        """
        query = db.query(Job)

        if status and status.upper() != "ALL":
            query = query.filter(Job.status == status.upper())

        if search and search.strip():
            s = f"%{search.strip()}%"
            query = query.filter(
                or_(Job.job_id.ilike(s), Job.dataset_name.ilike(s))
            )

        total = query.count()
        offset = (page - 1) * limit
        jobs = query.order_by(desc(Job.submitted_at)).offset(offset).limit(limit).all()
        return total, jobs

    def get_job_word_frequencies(
        self, db: Session, job_id: str, limit: Optional[int] = None
    ) -> List[WordFrequency]:
        """Queries sorted word frequencies for a specific job."""
        query = (
            db.query(WordFrequency)
            .filter(WordFrequency.job_id == job_id)
            .order_by(WordFrequency.rank)
        )
        if limit and limit > 0:
            query = query.limit(limit)
        return query.all()

    def read_job_logs(self, job: Job, max_lines: int = 200) -> str:
        """Reads the job execution log file from disk."""
        if not job.log_file_path:
            return "No log file specified for this job."

        log_path = Path(job.log_file_path)
        if not log_path.is_file():
            # Check default logs directory
            fallback = settings.get_logs_path() / "jobs" / f"{job.job_id}.log"
            if fallback.is_file():
                log_path = fallback
            else:
                return f"Log file not found: {log_path}"

        try:
            with open(log_path, "r", encoding="utf-8", errors="replace") as f:
                lines = f.readlines()
                if len(lines) > max_lines:
                    return "".join(lines[-max_lines:])
                return "".join(lines)
        except Exception as e:
            return f"Error reading log file: {e}"

    async def cancel_job(self, db: Session, job_id: str) -> Tuple[bool, str]:
        """
        Attempts to cancel an active job by killing the YARN application via 'yarn application -kill <app_id>'.
        """
        job = self.get_job_by_id(db, job_id)
        if not job:
            return False, f"Job {job_id} not found."

        if job.status not in ["QUEUED", "RUNNING"]:
            return False, f"Job is in state {job.status} and cannot be cancelled."

        if not job.yarn_application_id:
            job.status = "CANCELLED"
            job.error_message = "Cancelled by user before YARN application was assigned."
            db.commit()
            return True, "Job marked as CANCELLED."

        # Kill YARN application
        yarn_bin = settings.get_yarn_bin()
        cmd = [yarn_bin, "application", "-kill", job.yarn_application_id]
        res = await execute_command(cmd, timeout=30)

        if res.is_success or "Killed application" in res.stdout:
            job.status = "CANCELLED"
            job.error_message = f"YARN application {job.yarn_application_id} terminated by user."
            db.commit()
            return True, f"Application {job.yarn_application_id} cancelled successfully."
        else:
            err = res.stderr or res.stdout or "Failed to kill YARN application"
            return False, err


from pathlib import Path

job_service = JobService()
