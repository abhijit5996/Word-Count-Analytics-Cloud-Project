"""
FastAPI route handlers.
"""
from app.routers.health import router as health_router
from app.routers.upload import router as upload_router
from app.routers.hdfs import router as hdfs_router
from app.routers.processing import router as processing_router
from app.routers.jobs import router as jobs_router
from app.routers.analytics import router as analytics_router
from app.routers.cluster import router as cluster_router

__all__ = [
    "health_router",
    "upload_router",
    "hdfs_router",
    "processing_router",
    "jobs_router",
    "analytics_router",
    "cluster_router",
]
