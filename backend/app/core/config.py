import os
import shutil
from pathlib import Path
from typing import List, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Centralized application configuration loaded from environment variables and .env file.
    """
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    # Application settings
    APP_NAME: str = "Hadoop Analytics API"
    APP_VERSION: str = "1.0.0"
    APP_HOST: str = "0.0.0.0"
    APP_PORT: int = 8000
    DEBUG: bool = False

    # CORS Configuration
    CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:3000"
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            if v.startswith("[") and v.endswith("]"):
                import json
                try:
                    return json.loads(v)
                except Exception:
                    pass
            return [i.strip() for i in v.split(",") if i.strip()]
        return v

    # Hadoop & Java environment
    HADOOP_HOME: str = os.getenv("HADOOP_HOME", "/usr/local/hadoop")
    JAVA_HOME: str = os.getenv("JAVA_HOME", "/usr/lib/jvm/java-11-openjdk-amd64")

    # HDFS Settings
    HDFS_URI: str = "hdfs://localhost:9000"
    HDFS_USER_DIR: str = "/user/abhijit"
    HDFS_INPUT_DIR: str = "/user/abhijit/wordcount/input"
    HDFS_OUTPUT_DIR: str = "/user/abhijit/wordcount/output"

    # Hadoop daemon web endpoints (localhost for a local pseudo-distributed install)
    HADOOP_NAMENODE_HOST: str = "localhost"
    HADOOP_DATANODE_HOST: str = "localhost"
    HADOOP_SECONDARYNAMENODE_HOST: str = "localhost"
    YARN_RESOURCEMANAGER_HOST: str = "localhost"
    YARN_NODEMANAGER_HOST: str = "localhost"

    # Hadoop Streaming JAR
    HADOOP_STREAMING_JAR: str = (
        "/usr/local/hadoop/share/hadoop/tools/lib/hadoop-streaming-3.3.6.jar"
    )

    # Mapper & Reducer Scripts
    MAPPER_PATH: str = "/home/abhijit-das/mapreduce-wordcount/mapper.py"
    REDUCER_PATH: str = "/home/abhijit-das/mapreduce-wordcount/reducer.py"

    # Local storage
    UPLOAD_DIR: str = "uploads"
    LOGS_DIR: str = "logs"
    RESULTS_DIR: str = "results"
    DATABASE_URL: str = "sqlite:///./hadoop_analytics.db"

    # Operational limits
    MAX_UPLOAD_SIZE_MB: int = 50
    JOB_TIMEOUT_SECONDS: int = 600

    def get_base_dir(self) -> Path:
        """Returns the project base directory."""
        return Path(__file__).resolve().parent.parent.parent

    def get_upload_path(self) -> Path:
        p = self.get_base_dir() / self.UPLOAD_DIR
        p.mkdir(parents=True, exist_ok=True)
        return p

    def get_logs_path(self) -> Path:
        p = self.get_base_dir() / self.LOGS_DIR
        p.mkdir(parents=True, exist_ok=True)
        return p

    def get_results_path(self) -> Path:
        p = self.get_base_dir() / self.RESULTS_DIR
        p.mkdir(parents=True, exist_ok=True)
        return p

    def get_hadoop_bin(self) -> str:
        """Finds the hadoop executable path."""
        # 1. From HADOOP_HOME/bin/hadoop
        cand = Path(self.HADOOP_HOME) / "bin" / "hadoop"
        if cand.is_file() and os.access(cand, os.X_OK):
            return str(cand)
        # 2. From PATH
        system_bin = shutil.which("hadoop")
        if system_bin:
            return system_bin
        return str(cand)

    def get_hdfs_bin(self) -> str:
        """Finds the hdfs executable path."""
        cand = Path(self.HADOOP_HOME) / "bin" / "hdfs"
        if cand.is_file() and os.access(cand, os.X_OK):
            return str(cand)
        system_bin = shutil.which("hdfs")
        if system_bin:
            return system_bin
        return str(cand)

    def get_yarn_bin(self) -> str:
        """Finds the yarn executable path."""
        cand = Path(self.HADOOP_HOME) / "bin" / "yarn"
        if cand.is_file() and os.access(cand, os.X_OK):
            return str(cand)
        system_bin = shutil.which("yarn")
        if system_bin:
            return system_bin
        return str(cand)

    def get_execution_env(self) -> dict:
        """
        Builds the environment dictionary containing HADOOP_HOME, JAVA_HOME,
        and updated PATH for subprocess calls.
        """
        env = os.environ.copy()
        if self.HADOOP_HOME:
            env["HADOOP_HOME"] = self.HADOOP_HOME
            hadoop_bin = str(Path(self.HADOOP_HOME) / "bin")
            hadoop_sbin = str(Path(self.HADOOP_HOME) / "sbin")
            current_path = env.get("PATH", "")
            env["PATH"] = f"{hadoop_bin}:{hadoop_sbin}:{current_path}"
        if self.JAVA_HOME:
            env["JAVA_HOME"] = self.JAVA_HOME
            java_bin = str(Path(self.JAVA_HOME) / "bin")
            env["PATH"] = f"{java_bin}:{env.get('PATH', '')}"
        return env


settings = Settings()
