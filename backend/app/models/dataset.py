import datetime
from sqlalchemy import Column, Integer, String, DateTime, BigInteger
from sqlalchemy.orm import relationship
from app.core.database import Base


class Dataset(Base):
    __tablename__ = "datasets"

    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(String(64), unique=True, index=True, nullable=False)
    filename = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    local_path = Column(String(512), nullable=False)
    hdfs_path = Column(String(512), nullable=True)
    file_size = Column(BigInteger, default=0)
    file_type = Column(String(64), default="text/plain")
    line_count = Column(Integer, default=0)
    status = Column(String(32), default="uploaded")  # uploaded, hdfs_staged, failed
    uploaded_at = Column(DateTime, default=datetime.datetime.utcnow)

    # Relationships
    jobs = relationship("Job", back_populates="dataset", cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "dataset_id": self.dataset_id,
            "filename": self.filename,
            "original_filename": self.original_filename,
            "local_path": self.local_path,
            "hdfs_path": self.hdfs_path,
            "file_size": self.file_size,
            "file_type": self.file_type,
            "line_count": self.line_count,
            "status": self.status,
            "uploaded_at": self.uploaded_at.isoformat() if self.uploaded_at else None,
        }
