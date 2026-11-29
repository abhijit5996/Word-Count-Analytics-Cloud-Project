import logging
import sys
from pathlib import Path
from app.core.config import settings

def setup_logging() -> logging.Logger:
    """Configures application and file logging."""
    logs_dir = settings.get_logs_path()
    log_file = logs_dir / "app.log"

    logger = logging.getLogger("hadoop_analytics")
    logger.setLevel(logging.DEBUG if settings.DEBUG else logging.INFO)

    # Avoid duplicate handlers if re-called
    if not logger.handlers:
        # Console Handler
        c_handler = logging.StreamHandler(sys.stdout)
        c_format = logging.Formatter(
            fmt="%(asctime)s [%(levelname)s] [%(name)s:%(lineno)d] %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S"
        )
        c_handler.setFormatter(c_format)
        c_handler.setLevel(logging.DEBUG if settings.DEBUG else logging.INFO)
        logger.addHandler(c_handler)

        # File Handler
        try:
            f_handler = logging.FileHandler(log_file, encoding="utf-8")
            f_format = logging.Formatter(
                fmt="%(asctime)s [%(levelname)s] [%(name)s:%(filename)s:%(lineno)d] %(message)s",
                datefmt="%Y-%m-%d %H:%M:%S"
            )
            f_handler.setFormatter(f_format)
            f_handler.setLevel(logging.DEBUG)
            logger.addHandler(f_handler)
        except Exception as e:
            print(f"Warning: Could not create log file handler: {e}", file=sys.stderr)

    return logger

logger = setup_logging()
