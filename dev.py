#!/usr/bin/env python3
"""Start frontend and worker (backend) in this Cursor/VS Code terminal.

Run:  python3 dev.py
Stop: Ctrl+C, or close this terminal tab.
"""

from __future__ import annotations

import os
import signal
import subprocess
import sys
import threading
import time
from pathlib import Path

import run as launcher

ROOT = Path(__file__).resolve().parent
WORKER_PREFIX = "[worker]   "
FRONTEND_PREFIX = "[frontend] "


def start_process(args: list[str], *, cwd: Path, env: dict[str, str]) -> subprocess.Popen:
    return subprocess.Popen(
        args,
        cwd=cwd,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        start_new_session=True,
        bufsize=1,
        text=True,
    )


def pipe_output(proc: subprocess.Popen, prefix: str) -> None:
    assert proc.stdout is not None
    for line in proc.stdout:
        sys.stdout.write(f"{prefix}{line}")
        sys.stdout.flush()


def stop_process(proc: subprocess.Popen | None) -> None:
    if proc is None or proc.poll() is not None:
        return
    try:
        os.killpg(proc.pid, signal.SIGTERM)
    except (ProcessLookupError, PermissionError, OSError):
        try:
            proc.terminate()
        except ProcessLookupError:
            return
    deadline = time.time() + 5
    while time.time() < deadline and proc.poll() is None:
        time.sleep(0.1)
    if proc.poll() is None:
        try:
            os.killpg(proc.pid, signal.SIGKILL)
        except (ProcessLookupError, PermissionError, OSError):
            try:
                proc.kill()
            except ProcessLookupError:
                pass
        proc.wait(timeout=3)


def main() -> None:
    launcher.require_cmd("node")
    launcher.require_cmd("npm")
    launcher.require_cmd("lsof")
    launcher.ensure_backend_deps()
    launcher.ensure_playwright()
    launcher.ensure_frontend_deps()
    launcher.free_port(8000)
    launcher.free_port(3000)

    env = os.environ.copy()
    env["PLAYWRIGHT_BROWSERS_PATH"] = str(launcher.PLAYWRIGHT_BROWSERS)
    api_url = env.get("NEXT_PUBLIC_API_URL", "http://127.0.0.1:8000")
    env["NEXT_PUBLIC_API_URL"] = api_url

    worker = start_process(
        [
            str(launcher.VENV_PYTHON),
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            "8000",
        ],
        cwd=launcher.BACKEND_DIR,
        env=env,
    )
    frontend = start_process(
        ["npm", "run", "dev"],
        cwd=launcher.FRONTEND_DIR,
        env=env,
    )
    processes = {"worker": worker, "frontend": frontend}

    def shutdown(_signum=None, _frame=None) -> None:
        for proc in processes.values():
            stop_process(proc)

    signal.signal(signal.SIGINT, shutdown)
    signal.signal(signal.SIGTERM, shutdown)
    if hasattr(signal, "SIGHUP"):
        signal.signal(signal.SIGHUP, shutdown)

    threading.Thread(target=pipe_output, args=(worker, WORKER_PREFIX), daemon=True).start()
    threading.Thread(target=pipe_output, args=(frontend, FRONTEND_PREFIX), daemon=True).start()

    print("Worker:   http://127.0.0.1:8000")
    print("Frontend: http://localhost:3000")
    print("Закройте эту консоль (или Ctrl+C), чтобы остановить оба процесса.")
    sys.stdout.flush()

    try:
        while True:
            for name, proc in processes.items():
                code = proc.poll()
                if code is not None:
                    print(f"{name} остановился (код {code}).", file=sys.stderr)
                    shutdown()
                    sys.exit(code or 1)
            time.sleep(0.3)
    except KeyboardInterrupt:
        shutdown()


if __name__ == "__main__":
    main()
