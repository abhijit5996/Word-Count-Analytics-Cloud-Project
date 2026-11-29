import asyncio
import os
import time
from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional, Dict
from app.core.config import settings
from app.core.logging_config import logger


@dataclass
class CommandResult:
    returncode: int
    stdout: str
    stderr: str
    duration: float
    command: List[str]

    @property
    def is_success(self) -> bool:
        return self.returncode == 0


async def execute_command(
    cmd: List[str],
    timeout: Optional[int] = None,
    cwd: Optional[str] = None,
    custom_env: Optional[Dict[str, str]] = None,
    log_file: Optional[Path] = None,
) -> CommandResult:
    """
    Executes an external system command asynchronously and safely without shell=True.
    
    Args:
        cmd: List of command arguments.
        timeout: Execution timeout in seconds (defaults to settings.JOB_TIMEOUT_SECONDS).
        cwd: Current working directory.
        custom_env: Optional environment dictionary override.
        log_file: Optional path where stdout and stderr will be written.
    """
    if not cmd:
        raise ValueError("Command argument list cannot be empty")

    timeout = timeout or settings.JOB_TIMEOUT_SECONDS
    env = custom_env or settings.get_execution_env()

    # Log command without exposing secrets
    logger.info(f"Executing command: {' '.join(cmd[:6])}{'...' if len(cmd) > 6 else ''}")
    start_time = time.time()

    try:
        proc = await asyncio.create_subprocess_exec(
            *cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            cwd=cwd,
            env=env,
        )

        try:
            stdout_bytes, stderr_bytes = await asyncio.wait_for(
                proc.communicate(), timeout=timeout
            )
        except asyncio.TimeoutError:
            logger.error(f"Command timed out after {timeout} seconds: {cmd[0]}")
            try:
                proc.kill()
                await proc.wait()
            except Exception as e:
                logger.error(f"Error killing timed out process: {e}")
            raise TimeoutError(f"Command execution timed out after {timeout}s: {cmd[0]}")

        duration = time.time() - start_time
        stdout = stdout_bytes.decode("utf-8", errors="replace")
        stderr = stderr_bytes.decode("utf-8", errors="replace")
        returncode = proc.returncode if proc.returncode is not None else -1

        # Optionally persist command output to a dedicated log file
        if log_file:
            try:
                log_file.parent.mkdir(parents=True, exist_ok=True)
                with open(log_file, "a", encoding="utf-8") as f:
                    f.write(f"\n--- COMMAND: {' '.join(cmd)} ---\n")
                    f.write(f"--- DURATION: {duration:.2f}s | EXIT CODE: {returncode} ---\n")
                    if stdout:
                        f.write(f"--- STDOUT ---\n{stdout}\n")
                    if stderr:
                        f.write(f"--- STDERR ---\n{stderr}\n")
            except Exception as e:
                logger.warning(f"Could not append to log file {log_file}: {e}")

        logger.info(
            f"Command finished in {duration:.2f}s with exit code {returncode}"
        )
        return CommandResult(
            returncode=returncode,
            stdout=stdout,
            stderr=stderr,
            duration=duration,
            command=cmd,
        )

    except FileNotFoundError as e:
        duration = time.time() - start_time
        err_msg = f"Executable not found on system: {cmd[0]} ({e})"
        logger.error(err_msg)
        return CommandResult(
            returncode=127,
            stdout="",
            stderr=err_msg,
            duration=duration,
            command=cmd,
        )
    except Exception as e:
        duration = time.time() - start_time
        logger.error(f"Subprocess execution error: {e}", exc_info=True)
        return CommandResult(
            returncode=-1,
            stdout="",
            stderr=str(e),
            duration=duration,
            command=cmd,
        )
