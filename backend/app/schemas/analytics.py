from typing import List, Optional
from pydantic import BaseModel


class WordItem(BaseModel):
    rank: Optional[int] = None
    word: str
    frequency: int
    percentage: Optional[float] = None


class AnalyticsOverview(BaseModel):
    success: bool
    total_files_processed: int
    total_words_processed: int
    unique_words: int
    successful_jobs: int
    failed_jobs: int
    running_jobs: int
    queued_jobs: int
    success_rate: float


class WordFrequencyAnalysis(BaseModel):
    success: bool
    job_id: str
    dataset_name: str
    total_words: int
    unique_words: int
    most_frequent_word: Optional[str] = None
    most_frequent_count: Optional[int] = None
    least_frequent_word: Optional[str] = None
    least_frequent_count: Optional[int] = None
    average_word_length: float
    vocabulary_diversity_percentage: float
    top_10: List[WordItem]
    top_25: List[WordItem]
    top_50: List[WordItem]
    words: List[WordItem]


class ActivityItem(BaseModel):
    date: str
    words: int


class ProcessingActivityResponse(BaseModel):
    success: bool
    range: str
    data: List[ActivityItem]


class DistributionItem(BaseModel):
    name: str
    count: int
    percentage: float
    color: str


class DistributionResponse(BaseModel):
    success: bool
    total_jobs: int
    distribution: List[DistributionItem]


class TopWordsResponse(BaseModel):
    success: bool
    total_words: int
    unique_words: int
    words: List[WordItem]

