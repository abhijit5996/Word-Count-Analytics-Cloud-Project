import re
from pathlib import Path
from typing import List, Dict, Optional, Tuple
from app.core.config import settings
from app.core.logging_config import logger
from app.utils.command_executor import execute_command, CommandResult


class HDFSService:
    """
    Interacts with the Hadoop Distributed File System (HDFS) via the CLI.
    """

    def __init__(self):
        self.hdfs_bin = settings.get_hdfs_bin()

    async def check_hdfs_available(self) -> bool:
        """Verifies if HDFS CLI is accessible and responsive."""
        try:
            res = await execute_command([self.hdfs_bin, "dfs", "-ls", "/"], timeout=8)
            return res.is_success
        except Exception as e:
            logger.warning(f"HDFS availability check failed: {e}")
            return False

    async def ensure_directory(self, hdfs_dir: str) -> bool:
        """Creates an HDFS directory if it does not already exist."""
        cmd = [self.hdfs_bin, "dfs", "-mkdir", "-p", hdfs_dir]
        res = await execute_command(cmd, timeout=30)
        if not res.is_success:
            logger.error(f"Failed to create HDFS directory {hdfs_dir}: {res.stderr}")
            return False
        return True

    async def test_exists(self, hdfs_path: str) -> bool:
        """Tests whether a file or directory exists in HDFS."""
        cmd = [self.hdfs_bin, "dfs", "-test", "-e", hdfs_path]
        res = await execute_command(cmd, timeout=15)
        return res.returncode == 0

    async def upload_file(
        self, local_path: Path, hdfs_dest_path: str, overwrite: bool = False
    ) -> Tuple[bool, str]:
        """
        Uploads a local file to HDFS using 'hdfs dfs -put'.
        Returns (success: bool, error_message: str).
        """
        if not local_path.is_file():
            return False, f"Local source file does not exist: {local_path}"

        # Ensure target directory exists
        target_dir = str(Path(hdfs_dest_path).parent).replace("\\", "/")
        if not await self.ensure_directory(target_dir):
            return False, f"Could not create HDFS target directory: {target_dir}"

        # Check if already exists in HDFS
        exists = await self.test_exists(hdfs_dest_path)
        if exists and not overwrite:
            logger.info(f"File already exists in HDFS: {hdfs_dest_path}")
            return True, ""

        cmd = [self.hdfs_bin, "dfs", "-put"]
        if overwrite:
            cmd.append("-f")
        cmd.extend([str(local_path), hdfs_dest_path])

        res = await execute_command(cmd, timeout=120)
        if not res.is_success:
            err = res.stderr or res.stdout or "Unknown HDFS upload error"
            logger.error(f"HDFS put failed for {local_path} -> {hdfs_dest_path}: {err}")
            return False, err

        logger.info(f"Successfully uploaded {local_path} to HDFS: {hdfs_dest_path}")
        return True, ""

    async def list_files(self, hdfs_dir: str) -> List[Dict]:
        """
        Lists files in an HDFS directory and returns structured file metadata.
        """
        cmd = [self.hdfs_bin, "dfs", "-ls", hdfs_dir]
        res = await execute_command(cmd, timeout=20)
        if not res.is_success:
            logger.warning(f"Failed to list HDFS dir {hdfs_dir}: {res.stderr}")
            return []

        files = []
        for line in res.stdout.strip().splitlines():
            line = line.strip()
            if not line or line.startswith("Found"):
                continue
            parts = line.split()
            if len(parts) >= 8:
                permissions = parts[0]
                replication = parts[1]
                owner = parts[2]
                group = parts[3]
                size = parts[4]
                date_str = f"{parts[5]} {parts[6]}"
                path = parts[7]
                name = Path(path).name
                is_dir = permissions.startswith("d")

                files.append({
                    "name": name,
                    "path": path,
                    "is_directory": is_dir,
                    "permissions": permissions,
                    "replication": replication,
                    "owner": owner,
                    "group": group,
                    "size_bytes": int(size) if size.isdigit() else 0,
                    "modified_at": date_str,
                })
        return files

    async def read_output(self, hdfs_output_dir: str) -> Tuple[bool, str]:
        """
        Reads MapReduce output part files from the given HDFS directory.
        Uses 'hdfs dfs -cat <hdfs_output_dir>/part-*'
        """
        # First verify output directory exists
        exists = await self.test_exists(hdfs_output_dir)
        if not exists:
            return False, f"HDFS output directory does not exist: {hdfs_output_dir}"

        cat_target = f"{hdfs_output_dir.rstrip('/')}/part-*"
        cmd = [self.hdfs_bin, "dfs", "-cat", cat_target]
        res = await execute_command(cmd, timeout=60)

        if not res.is_success:
            err = res.stderr or "Could not read output part files from HDFS"
            logger.error(f"Failed to read HDFS output from {cat_target}: {err}")
            return False, err

        return True, res.stdout

    async def get_storage_overview(self) -> Dict:
        """
        Retrieves actual storage capacity from 'hdfs dfs -df -h'.
        """
        cmd = [self.hdfs_bin, "dfs", "-df", "-h", "/"]
        res = await execute_command(cmd, timeout=15)
        if not res.is_success:
            return {
                "filesystem": "/",
                "size": "Unknown",
                "used": "Unknown",
                "available": "Unknown",
                "use_percentage": 0.0,
                "raw_report": res.stderr
            }

        lines = [l.strip() for l in res.stdout.strip().splitlines() if l.strip()]
        if len(lines) >= 2:
            parts = lines[1].split()
            if len(parts) >= 5:
                # e.g.: Filesystem Size Used Available Use%
                pct_str = parts[4].replace("%", "")
                try:
                    pct = float(pct_str)
                except ValueError:
                    pct = 0.0
                return {
                    "filesystem": parts[0],
                    "size": parts[1],
                    "used": parts[2],
                    "available": parts[3],
                    "use_percentage": pct,
                    "raw_report": res.stdout
                }

        return {
            "filesystem": "/",
            "size": "Unknown",
            "used": "Unknown",
            "available": "Unknown",
            "use_percentage": 0.0,
            "raw_report": res.stdout
        }


hdfs_service = HDFSService()
