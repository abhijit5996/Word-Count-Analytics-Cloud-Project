from fastapi import APIRouter
from app.services.cluster_service import cluster_service

router = APIRouter(prefix="/cluster", tags=["Hadoop Cluster"])


@router.get("/status")
async def get_cluster_status():
    """
    Queries actual single-node Hadoop services:
    NameNode, DataNode, SecondaryNameNode, ResourceManager, NodeManager,
    and single-node DFS storage report.
    """
    return await cluster_service.get_cluster_status()


@router.get("/resources")
async def get_cluster_resources():
    """
    Queries actual YARN resource allocation and active node counts.
    """
    return await cluster_service.get_cluster_resources()
