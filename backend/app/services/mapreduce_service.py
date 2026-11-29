import asyncio
import datetime
import os
import re
import time
from pathlib import Path
from typing import Optional, Tuple
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import SessionLocal
from app.core.logging_config import logger
from app.models.dataset import Dataset
from app.models.job import Job
from app.models.word_frequency import WordFrequency
from app.services.hdfs_service import hdfs_service
from app.services.analytics_service import analytics_service
from app.utils.command_executor import execute_command


class MapReduceService:
    """
    Submits, executes, and monitors Apache Hadoop Streaming MapReduce jobs.
    """

    def validate_prerequisites(self) -> Tuple[bool, str]:
        """Verifies that Streaming JAR, mapper script, and reducer script exist on disk."""
        jar_path = Path(settings.HADOOP_STREAMING_JAR)
        mapper_path = Path(settings.MAPPER_PATH)
        reducer_path = Path(settings.REDUCER_PATH)

        if not jar_path.is_file():
            return False, f"Hadoop Streaming JAR not found: {jar_path}"
        if not mapper_path.is_file():
            return False, f"Mapper script not found: {mapper_path}"
        if not reducer_path.is_file():
            return False, f"Reducer script not found: {reducer_path}"

        return True, ""

    def generate_job_id(self) -> str:
        """Generates a unique, chronological Hadoop job identifier."""
        ts = int(time.time())
        rand_num = int(time.time() * 1000) % 10000
        return f"job_{ts}_{rand_num:04d}"

    async def submit_job(self, dataset: Dataset, db: Session) -> Job:
        """
        Creates a new Job in QUEUED state and dispatches the MapReduce execution workflow.
        """
        job_id = self.generate_job_id()
        hdfs_input_path = dataset.hdfs_path or f"{settings.HDFS_INPUT_DIR}/{dataset.filename}"
        hdfs_output_path = f"{settings.HDFS_OUTPUT_DIR}/{job_id}"

        # Setup dedicated log file for this job
        log_dir = settings.get_logs_path() / "jobs"
        log_dir.mkdir(parents=True, exist_ok=True)
        log_file = log_dir / f"{job_id}.log"

        new_job = Job(
            job_id=job_id,
            dataset_id=dataset.dataset_id,
            dataset_name=dataset.original_filename,
            status="QUEUED",
            hdfs_input_path=hdfs_input_path,
            hdfs_output_path=hdfs_output_path,
            log_file_path=str(log_file),
            submitted_at=datetime.datetime.utcnow(),
        )
        db.add(new_job)
        db.commit()
        db.refresh(new_job)

        # Launch non-blocking background task for actual Hadoop execution
        asyncio.create_task(
            self._execute_mapreduce_job_task(
                job_id=job_id,
                dataset_id=dataset.dataset_id,
                hdfs_input_path=hdfs_input_path,
                hdfs_output_path=hdfs_output_path,
                log_file=log_file,
            )
        )

        return new_job

    async def _execute_mapreduce_job_task(
        self,
        job_id: str,
        dataset_id: str,
        hdfs_input_path: str,
        hdfs_output_path: str,
        log_file: Path,
    ):
        """
        Asynchronous worker that executes the Hadoop Streaming command,
        monitors status, retrieves HDFS output, parses word frequency results,
        and records completion in SQLite.
        """
        logger.info(f"Starting MapReduce execution task for {job_id}...")
        start_time = time.time()

        # Open dedicated DB session for this async task
        db: Session = SessionLocal()
        try:
            job = db.query(Job).filter(Job.job_id == job_id).first()
            if not job:
                logger.error(f"Job {job_id} not found in database during task execution.")
                return

            job.status = "RUNNING"
            job.started_at = datetime.datetime.utcnow()
            db.commit()

            # 1. Validate scripts & JAR
            valid, err = self.validate_prerequisites()
            if not valid:
                logger.error(f"Prerequisite validation failed for {job_id}: {err}")
                job.status = "FAILED"
                job.error_message = err
                job.completed_at = datetime.datetime.utcnow()
                db.commit()
                return

            # 2. Build Hadoop Streaming command
            # hadoop jar $HADOOP_STREAMING_JAR \
            #   -files mapper.py,reducer.py \
            #   -mapper "python3 mapper.py" \
            #   -reducer "python3 reducer.py" \
            #   -input HDFS_INPUT_PATH \
            #   -output HDFS_OUTPUT_PATH
            hadoop_bin = settings.get_hadoop_bin()
            files_arg = f"{settings.MAPPER_PATH},{settings.REDUCER_PATH}"
            mapper_cmd = "python3 mapper.py"
            reducer_cmd = "python3 reducer.py"

            cmd = [
                hadoop_bin,
                "jar",
                settings.HADOOP_STREAMING_JAR,
                "-files",
                files_arg,
                "-mapper",
                mapper_cmd,
                "-reducer",
                reducer_cmd,
                "-input",
                hdfs_input_path,
                "-output",
                hdfs_output_path,
            ]

            # 3. Execute command safely
            cmd_res = await execute_command(
                cmd=cmd,
                timeout=settings.JOB_TIMEOUT_SECONDS,
                log_file=log_file,
            )

            # 4. Extract YARN application ID from stdout/stderr if available
            combined_output = f"{cmd_res.stdout}\n{cmd_res.stderr}"
            yarn_match = re.search(r"Submitted application (application_\d+_\d+)", combined_output)
            if not yarn_match:
                yarn_match = re.search(r"Running job:\s+(job_\d+_\d+)", combined_output)
            if yarn_match:
                job.yarn_application_id = yarn_match.group(1)
                db.commit()
                logger.info(f"Captured YARN application ID for {job_id}: {job.yarn_application_id}")

            duration = round(time.time() - start_time, 2)
            job.processing_time = duration

            # 5. Check execution result
            if not cmd_res.is_success:
                err_msg = cmd_res.stderr or cmd_res.stdout or "Hadoop Streaming job failed with non-zero exit code"
                logger.error(f"Hadoop job {job_id} failed: {err_msg[:300]}")
                job.status = "FAILED"
                job.error_message = err_msg[-1000:]
                job.completed_at = datetime.datetime.utcnow()
                db.commit()
                return

            # 6. Verify HDFS output exists and read it
            read_success, raw_output = await hdfs_service.read_output(hdfs_output_path)
            if not read_success or not raw_output.strip():
                err_msg = f"MapReduce job finished but could not read HDFS output from {hdfs_output_path}: {raw_output}"
                logger.error(err_msg)
                job.status = "FAILED"
                job.error_message = err_msg
                job.completed_at = datetime.datetime.utcnow()
                db.commit()
                return

            # 7. Persist raw output locally for caching / fast download
            results_dir = settings.get_results_path()
            raw_result_file = results_dir / f"{job_id}_raw.txt"
            try:
                with open(raw_result_file, "w", encoding="utf-8") as f:
                    f.write(raw_output)
            except Exception as e:
                logger.warning(f"Could not save local raw result file: {e}")

            # 8. Parse word count output robustly
            parsed_words = analytics_service.parse_wordcount_output(raw_output)
            summary = analytics_service.compute_summary_statistics(parsed_words)

            # 9. Store WordFrequency entries in SQLite
            db.query(WordFrequency).filter(WordFrequency.job_id == job_id).delete()
            for item in parsed_words:
                wf = WordFrequency(
                    job_id=job_id,
                    rank=item["rank"],
                    word=item["word"],
                    frequency=item["frequency"],
                    percentage=item["percentage"],
                )
                db.add(wf)

            # 10. Update job status to COMPLETED
            job.status = "COMPLETED"
            job.total_words = summary["total_words"]
            job.unique_words = summary["unique_words"]
            job.completed_at = datetime.datetime.utcnow()
            job.error_message = None
            db.commit()

            logger.info(
                f"Job {job_id} completed successfully in {duration:.2f}s! "
                f"Words: {summary['total_words']} total, {summary['unique_words']} unique."
            )

        except Exception as e:
            logger.error(f"Unhandled exception in MapReduce task {job_id}: {e}", exc_info=True)
            job = db.query(Job).filter(Job.job_id == job_id).first()
            if job:
                job.status = "FAILED"
                job.error_message = f"Internal execution exception: {str(e)}"
                job.completed_at = datetime.datetime.utcnow()
                job.processing_time = round(time.time() - start_time, 2)
                db.commit()
        finally:
            db.close()


mapreduce_service = MapReduceService()
