from sqlalchemy import Column, Integer, String, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base


class WordFrequency(Base):
    __tablename__ = "word_frequencies"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(String(64), ForeignKey("jobs.job_id"), index=True, nullable=False)
    rank = Column(Integer, nullable=False)
    word = Column(String(255), nullable=False, index=True)
    frequency = Column(Integer, nullable=False)
    percentage = Column(Float, default=0.0)

    # Relationship
    job = relationship("Job", back_populates="word_frequencies")

    def to_dict(self):
        return {
            "rank": self.rank,
            "word": self.word,
            "frequency": self.frequency,
            "percentage": self.percentage,
        }
