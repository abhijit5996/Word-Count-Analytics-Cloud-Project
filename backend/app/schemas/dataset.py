from typing import Optional
from datetime import datetime
from pydantic import BaseModel, ConfigDict


class DatasetBase(BaseModel):
    filename: str
    original_filename: str
    file_size: int
    file_type: str = "text/plain"
    line_count: int = 0


class DatasetResponse(DatasetBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    dataset_id: str
    local_path: str
    hdfs_path: Optional[str] = None
    status: str
    uploaded_at: datetime


class DatasetUploadResponse(BaseModel):
    success: bool
    message: str
    dataset: dict


class HDFSUploadResponse(BaseModel):
    success: bool
    message: str
    dataset_id: str
    hdfs_path: str
