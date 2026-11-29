from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class JobSubmitRequest(BaseModel):
    dataset_id: str


class JobSubmitResponse(BaseModel):
    success: bool
    message: str
    job: dict


class JobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    job_id: str
    dataset_id: str
    dataset_name: str
    status: str
    yarn_application_id: Optional[str] = None
    hdfs_input_path: str
    hdfs_output_path: str
    total_words: int
    unique_words: int
    processing_time: float
    error_message: Optional[str] = None
    submitted_at: Optional[datetime] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class JobListResponse(BaseModel):
    success: bool
    total: int
    page: int
    limit: int
    jobs: List[dict]


class JobStatusResponse(BaseModel):
    success: bool
    job_id: str
    status: str
    yarn_application_id: Optional[str] = None
    processing_time: float
    error_message: Optional[str] = None
