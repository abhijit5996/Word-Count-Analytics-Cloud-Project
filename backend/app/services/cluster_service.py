import asyncio
import re
import shutil
from pathlib import Path
from typing import Dict, List, Optional
import httpx
from app.core.config import settings
from app.core.logging_config import logger
from app.utils.command_executor import execute_command, CommandResult


class ClusterService:
    """
    Inspects and monitors local single-node Apache Hadoop 3.3.6 services.
    Uses 'jps', 'hadoop version', 'hdfs dfsadmin -report', and 'yarn' CLI tools.
    """

    def _get_jps_bin(self) -> str:
        """Finds the jps executable path."""
        cand = Path(settings.JAVA_HOME) / "bin" / "jps"
        if cand.is_file():
            return str(cand)
        system_jps = shutil.which("jps")
        return system_jps or "jps"

    async def get_jps_processes(self) -> Dict[str, int]:
        """
        Runs jps and returns a mapping of daemon name to PID.
        e.g. {'NameNode': 14210, 'DataNode': 14450, ...}
        """
        jps_bin = self._get_jps_bin()
        res = await execute_command([jps_bin], timeout=10)
        daemons = {}
        if not res.is_success:
            logger.warning(f"jps command failed: {res.stderr}")
            return daemons

        for line in res.stdout.strip().splitlines():
            line = line.strip()
            if not line:
                continue
            parts = line.split()
            if len(parts) >= 2 and parts[0].isdigit():
                pid = int(parts[0])
                name = parts[1]
                daemons[name] = pid
        return daemons

    async def get_hadoop_version(self) -> str:
        """Retrieves Hadoop version string from 'hadoop version'."""
        hadoop_bin = settings.get_hadoop_bin()
        res = await execute_command([hadoop_bin, "version"], timeout=10)
        if res.is_success and res.stdout:
            first_line = res.stdout.strip().splitlines()[0]
            return first_line
        return "Apache Hadoop 3.3.6"

    async def _check_daemon_http(self, client: httpx.AsyncClient, host: str, port: int) -> bool:
        try:
            response = await client.get(f"http://{host}:{port}/")
            return response.is_success
        except httpx.HTTPError as exc:
            logger.debug(f"Hadoop daemon endpoint {host}:{port} is unavailable: {exc}")
            return False

    async def get_daemon_status(self) -> List[Dict]:
        """Checks Hadoop web endpoints, which may run in separate containers."""
        definitions = [
            {
                "name": "NameNode",
                "role": "HDFS Metadata Master (Active)",
                "host": settings.HADOOP_NAMENODE_HOST,
                "port": 9870,
            },
            {
                "name": "DataNode",
                "role": "Local Block Storage Daemon",
                "host": settings.HADOOP_DATANODE_HOST,
                "port": 9864,
            },
            {
                "name": "ResourceManager",
                "role": "YARN Core Job Scheduler",
                "host": settings.YARN_RESOURCEMANAGER_HOST,
                "port": 8088,
            },
            {
                "name": "NodeManager",
                "role": "Local Container Executor",
                "host": settings.YARN_NODEMANAGER_HOST,
                "port": 8042,
            },
            {
                "name": "SecondaryNameNode",
                "role": "FSImage Checkpointer",
                "host": settings.HADOOP_SECONDARYNAMENODE_HOST,
                "port": 9868,
            },
        ]

        async with httpx.AsyncClient(timeout=3, trust_env=False) as client:
            running = await asyncio.gather(
                *(
                    self._check_daemon_http(client, daemon["host"], daemon["port"])
                    for daemon in definitions
                )
            )

        return [
            {
                **daemon,
                "status": "RUNNING" if is_running else "STOPPED",
                "pid": None,
                "active": "1/1 (Single-Node)" if "Node" in daemon["name"] else "Active Primary",
            }
            for daemon, is_running in zip(definitions, running)
        ]

    async def get_cluster_status(self) -> Dict:
        """
        Collects comprehensive status of all local single-node cluster daemons:
        NameNode, DataNode, SecondaryNameNode, ResourceManager, NodeManager.
        """
        daemons_status = await self.get_daemon_status()
        hadoop_ver = await self.get_hadoop_version()
        all_running = all(daemon["status"] == "RUNNING" for daemon in daemons_status)

        # Check DFS Admin report for actual single-node capacity
        hdfs_storage = await self._parse_dfsadmin_report()

        # Check YARN applications
        yarn_info = await self._get_yarn_summary()

        return {
            "success": True,
            "overall_health": "HEALTHY" if all_running else "DEGRADED",
            "cluster_profile": "Single-Node Pseudo-Distributed Hadoop 3.3.6",
            "hadoop_version": hadoop_ver,
            "daemons": daemons_status,
            "storage": hdfs_storage,
            "yarn": yarn_info
        }

    async def _parse_dfsadmin_report(self) -> Dict:
        """Parses 'hdfs dfsadmin -report' to retrieve exact single-node storage metrics."""
        hdfs_bin = settings.get_hdfs_bin()
        res = await execute_command([hdfs_bin, "dfsadmin", "-report"], timeout=15)
        if not res.is_success:
            return {
                "total": "Unavailable",
                "used": "Unavailable",
                "available": "Unavailable",
                "used_percentage": 0.0,
                "live_nodes": 0,
                "dead_nodes": 0,
                "missing_blocks": 0
            }

        stdout = res.stdout
        configured_match = re.search(r"Configured Capacity:\s+([0-9\.]+)\s+([A-Za-z]+)", stdout)
        dfs_used_match = re.search(r"DFS Used:\s+([0-9\.]+)\s+([A-Za-z]+)", stdout)
        dfs_remaining_match = re.search(r"DFS Remaining:\s+([0-9\.]+)\s+([A-Za-z]+)", stdout)
        dfs_used_pct_match = re.search(r"DFS Used%:\s+([0-9\.]+)%", stdout)
        live_nodes_match = re.search(r"Live datanodes\s+\((\d+)\):", stdout)
        dead_nodes_match = re.search(r"Dead datanodes\s+\((\d+)\):", stdout)

        total_str = f"{configured_match.group(1)} {configured_match.group(2)}" if configured_match else "Unknown"
        used_str = f"{dfs_used_match.group(1)} {dfs_used_match.group(2)}" if dfs_used_match else "Unknown"
        rem_str = f"{dfs_remaining_match.group(1)} {dfs_remaining_match.group(2)}" if dfs_remaining_match else "Unknown"
        pct = float(dfs_used_pct_match.group(1)) if dfs_used_pct_match else 0.0
        live_nodes = int(live_nodes_match.group(1)) if live_nodes_match else 0
        dead_nodes = int(dead_nodes_match.group(1)) if dead_nodes_match else 0

        return {
            "total": total_str,
            "used": used_str,
            "available": rem_str,
            "used_percentage": pct,
            "live_nodes": live_nodes,
            "dead_nodes": dead_nodes,
            "missing_blocks": 0
        }

    async def _get_yarn_summary(self) -> Dict:
        """Reads actual scheduler capacity and application metrics from YARN."""
        url = f"http://{settings.YARN_RESOURCEMANAGER_HOST}:8088/ws/v1/cluster/metrics"
        try:
            async with httpx.AsyncClient(timeout=5, trust_env=False) as client:
                response = await client.get(url)
                response.raise_for_status()
            metrics = response.json()["clusterMetrics"]
            required_metrics = {
                "totalMB",
                "allocatedMB",
                "totalVirtualCores",
                "allocatedVirtualCores",
                "appsRunning",
                "appsCompleted",
                "appsFailed",
                "activeNodes",
            }
            if not isinstance(metrics, dict) or not required_metrics.issubset(metrics):
                raise ValueError("YARN cluster metrics response is missing required fields")
        except (httpx.HTTPError, KeyError, ValueError, TypeError) as exc:
            logger.warning(f"Could not retrieve YARN cluster metrics: {exc}")
            return {
                "total_memory": "Unavailable",
                "used_memory": "Unavailable",
                "total_cores": 0,
                "allocated_cores": 0,
                "running_apps": 0,
                "completed_apps": 0,
                "failed_apps": 0,
                "active_nodes": 0,
            }

        return {
            "total_memory": f"{int(metrics['totalMB']) / 1024:.1f} GB",
            "used_memory": f"{int(metrics['allocatedMB']) / 1024:.1f} GB",
            "total_cores": int(metrics["totalVirtualCores"]),
            "allocated_cores": int(metrics["allocatedVirtualCores"]),
            "running_apps": int(metrics["appsRunning"]),
            "completed_apps": int(metrics["appsCompleted"]),
            "failed_apps": int(metrics["appsFailed"]),
            "active_nodes": int(metrics["activeNodes"]),
        }

    async def get_cluster_resources(self) -> Dict:
        """Endpoint wrapper for YARN cluster resource allocation."""
        summary = await self._get_yarn_summary()
        return {
            "success": True,
            "resources": summary
        }


cluster_service = ClusterService()
