import os
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from app.core.config import settings
from app.core.logging_config import logger
from app.core.database import init_db
from app.routers import (
    health_router,
    upload_router,
    hdfs_router,
    processing_router,
    jobs_router,
    analytics_router,
    cluster_router,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application startup and shutdown lifecycle management.
    """
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}...")
    
    # 1. Initialize SQLite Database Tables
    init_db()

    # 1b. Reconcile any stale RUNNING / QUEUED jobs from previous server instances
    try:
        from datetime import datetime
        from app.core.database import SessionLocal
        from app.models.job import Job
        with SessionLocal() as db:
            stale_jobs = db.query(Job).filter(Job.status.in_(["RUNNING", "QUEUED"])).all()
            if stale_jobs:
                logger.warning(f"Reconciling {len(stale_jobs)} stale job(s) found in RUNNING/QUEUED state on startup.")
                for sj in stale_jobs:
                    sj.status = "FAILED"
                    sj.error_message = "Execution interrupted: Server was restarted while job was active."
                    sj.completed_at = datetime.utcnow()
                db.commit()
    except Exception as e:
        logger.error(f"Error during job reconciliation on startup: {e}")

    # 2. Check and log environment sanity
    logger.info(f"HADOOP_HOME configured as: {settings.HADOOP_HOME}")
    logger.info(f"JAVA_HOME configured as: {settings.JAVA_HOME}")
    logger.info(f"HDFS URI: {settings.HDFS_URI} | User Dir: {settings.HDFS_USER_DIR}")

    # Ensure required directories exist
    settings.get_upload_path()
    settings.get_logs_path()
    settings.get_results_path()

    yield

    logger.info("Shutting down Hadoop Analytics API gracefully.")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Enterprise REST API for Hadoop Distributed MapReduce Processing & Word-Frequency Analytics.",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

# Configure CORS specifically for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Global Exception Handlers
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    logger.warning(f"HTTP {exc.status_code} on {request.url.path}: {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": exc.detail,
            "status_code": exc.status_code,
            "path": request.url.path,
        },
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    logger.warning(f"Validation error on {request.url.path}: {exc.errors()}")
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "error": "Request validation error",
            "details": exc.errors(),
            "path": request.url.path,
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error on {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": "Internal Server Error",
            "message": str(exc) if settings.DEBUG else "An unexpected error occurred.",
            "path": request.url.path,
        },
    )


# Mount All Routers under /api
app.include_router(health_router, prefix="/api")
app.include_router(upload_router, prefix="/api")
app.include_router(hdfs_router, prefix="/api")
app.include_router(processing_router, prefix="/api")
app.include_router(jobs_router, prefix="/api")
app.include_router(analytics_router, prefix="/api")
app.include_router(cluster_router, prefix="/api")


@app.get("/")
def root():
    return {
        "application": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "status": "online",
        "documentation": "/docs",
        "redoc": "/redoc",
        "api_prefix": "/api",
    }
