import os
from pathlib import Path
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from app.core.config import settings
from app.core.database import get_db
from app.services.hdfs_service import hdfs_service
from app.services.cluster_service import cluster_service

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
async def get_health(db: Session = Depends(get_db)):
    """
    Checks backend health and actual dependency availability:
    Hadoop, HDFS, and Database.
    """
    # 1. Database check
    db_available = False
    try:
        db.execute(text("SELECT 1"))
        db_available = True
    except Exception:
        db_available = False

    # 2. Hadoop CLI check
    hadoop_bin = settings.get_hadoop_bin()
    hadoop_available = Path(hadoop_bin).is_file() or bool(os.getenv("HADOOP_HOME"))

    # 3. HDFS check
    hdfs_available = await hdfs_service.check_hdfs_available()

    overall_status = "healthy" if (db_available and hadoop_available) else "degraded"

    return {
        "status": overall_status,
        "application": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "dependencies": {
            "hadoop": "available" if hadoop_available else "unavailable",
            "hdfs": "available" if hdfs_available else "unavailable",
            "database": "available" if db_available else "unavailable",
        },
    }


@router.get("/hadoop")
async def get_hadoop_health():
    """
    Detailed check for Hadoop executable paths and Java environment.
    """
    hadoop_bin = settings.get_hadoop_bin()
    hdfs_bin = settings.get_hdfs_bin()
    yarn_bin = settings.get_yarn_bin()

    daemons = await cluster_service.get_daemon_status()
    version_str = await cluster_service.get_hadoop_version()
    active_daemons = [
        daemon["name"] for daemon in daemons if daemon["status"] == "RUNNING"
    ]

    return {
        "success": True,
        "hadoop_home": settings.HADOOP_HOME,
        "java_home": settings.JAVA_HOME,
        "executables": {
            "hadoop": hadoop_bin,
            "hdfs": hdfs_bin,
            "yarn": yarn_bin,
        },
        "version": version_str,
        "active_daemons": active_daemons,
        "single_node_ready": bool(daemons) and len(active_daemons) == len(daemons),
    }
