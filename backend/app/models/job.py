import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base


class Job(Base):
    __tablename__ = "jobs"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(String(64), unique=True, index=True, nullable=False)
    dataset_id = Column(String(64), ForeignKey("datasets.dataset_id"), nullable=False)
    dataset_name = Column(String(255), nullable=False)
    status = Column(String(32), default="QUEUED", index=True)  # QUEUED, RUNNING, COMPLETED, FAILED, CANCELLED
    yarn_application_id = Column(String(128), nullable=True, index=True)
    hdfs_input_path = Column(String(512), nullable=False)
    hdfs_output_path = Column(String(512), nullable=False)
    total_words = Column(Integer, default=0)
    unique_words = Column(Integer, default=0)
    processing_time = Column(Float, default=0.0)  # Seconds
    error_message = Column(Text, nullable=True)
    log_file_path = Column(String(512), nullable=True)
    submitted_at = Column(DateTime, default=datetime.datetime.utcnow)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)

    # Relationships
    dataset = relationship("Dataset", back_populates="jobs")
    word_frequencies = relationship(
        "WordFrequency", back_populates="job", cascade="all, delete-orphan", order_by="WordFrequency.rank"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "job_id": self.job_id,
            "dataset_id": self.dataset_id,
            "dataset_name": self.dataset_name,
            "status": self.status,
            "yarn_application_id": self.yarn_application_id,
            "hdfs_input_path": self.hdfs_input_path,
            "hdfs_output_path": self.hdfs_output_path,
            "total_words": self.total_words,
            "unique_words": self.unique_words,
            "processing_time": self.processing_time,
            "error_message": self.error_message,
            "submitted_at": self.submitted_at.isoformat() if self.submitted_at else None,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "completed_at": self.completed_at.isoformat() if self.completed_at else None,
        }
