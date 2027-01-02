from __future__ import annotations

import base64
import json
import shutil
import subprocess
import sys
import threading
from pathlib import Path
from typing import Any

from .config import ROOT_DIR, settings

STORE_PATH = ROOT_DIR / "results-dir.json"
_LOCK = threading.Lock()
_current: str | None = None


def default_results_dir() -> Path:
    return Path(settings.results_dir).expanduser().resolve()


def _resolve_path(raw: str) -> Path:
    text = str(raw or "").strip()
    if not text:
        raise ValueError("path is empty")
    path = Path(text).expanduser()
    if not path.is_absolute():
        path = ROOT_DIR / path
    return path.resolve()


def _read_saved() -> Path | None:
    if not STORE_PATH.is_file():
        return None
    try:
        data = json.loads(STORE_PATH.read_text(encoding="utf-8"))
    except Exception:
        return None
    if not isinstance(data, dict):
        return None
    raw = str(data.get("path") or "").strip()
    if not raw:
        return None
    try:
        return _resolve_path(raw)
    except Exception:
        return None


def _write_saved(path: Path | None) -> None:
    if path is None or path == default_results_dir():
        STORE_PATH.unlink(missing_ok=True)
        tmp = STORE_PATH.with_suffix(".json.tmp")
        tmp.unlink(missing_ok=True)
        return
    tmp = STORE_PATH.with_suffix(".json.tmp")
    tmp.write_text(json.dumps({"path": str(path)}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(STORE_PATH)


def get_results_dir() -> Path:
    global _current
    with _LOCK:
        if _current is None:
            saved = _read_saved()
            _current = str(saved or default_results_dir())
        return Path(_current)


def set_results_dir(raw: str, *, create: bool = True) -> Path:
    global _current
    path = _resolve_path(raw)
    if path.exists() and not path.is_dir():
        raise ValueError("path exists and is not a folder")
    if not path.exists():
        if not create:
            raise ValueError("folder does not exist")
        path.mkdir(parents=True, exist_ok=True)
    with _LOCK:
        _write_saved(path)
        _current = str(path)
    return path


def public_info() -> dict[str, Any]:
    path = get_results_dir()
    default = default_results_dir()
    return {
        "resultsDir": str(path),
        "defaultResultsDir": str(default),
        "exists": path.is_dir(),
        "isDefault": path == default,
    }


_PICK_LOCK = threading.Lock()
_PICK_TIMEOUT_SEC = 300


def _normalize_picked(raw: str | None) -> str | None:
    text = str(raw or "").strip().strip('"').strip()
    if not text:
        return None
    if sys.platform == "win32":
        text = text.replace("/", "\\")
    path = Path(text).expanduser()
    if not path.is_absolute():
        return None
    text = str(path)
    while len(text) > 1 and text[-1] in "/\\":
        text = text[:-1]
    return text


def _applescript_string(value: str) -> str:
    return '"' + str(value).replace("\\", "\\\\").replace('"', '\\"') + '"'


def _powershell_string(value: str) -> str:
    encoded = base64.b64encode(str(value).encode("utf-8")).decode("ascii")
    return f'[System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("{encoded}"))'


def _pick_macos(initial: str | None, prompt: str) -> str | None:
    lines = [f"set thePrompt to {_applescript_string(prompt)}"]
    if initial and Path(initial).is_dir():
        lines.append(
            "set theFolder to choose folder with prompt thePrompt default location "
            f"(POSIX file {_applescript_string(initial)})"
        )
    else:
        lines.append("set theFolder to choose folder with prompt thePrompt")
    lines.append("POSIX path of theFolder")
    result = subprocess.run(
        ["osascript"],
        input="\n".join(lines),
        capture_output=True,
        text=True,
        timeout=_PICK_TIMEOUT_SEC,
    )
    if result.returncode != 0:
        err = (result.stderr or "").lower()
        if "cancel" in err or "отмен" in err:
            return None
        raise RuntimeError((result.stderr or result.stdout or "osascript failed").strip()[:300])
    return _normalize_picked(result.stdout)


def _pick_windows(initial: str | None, prompt: str) -> str | None:
    script = f"""
Add-Type -AssemblyName System.Windows.Forms
$dialog = New-Object System.Windows.Forms.FolderBrowserDialog
$dialog.Description = {_powershell_string(prompt)}
$dialog.ShowNewFolderButton = $true
"""
    if initial and Path(initial).is_dir():
        script += f"$dialog.SelectedPath = {_powershell_string(initial)}\n"
    script += """
$form = New-Object System.Windows.Forms.Form
$form.TopMost = $true
$form.ShowInTaskbar = $false
try {
  $result = $dialog.ShowDialog($form)
  if ($result -eq [System.Windows.Forms.DialogResult]::OK) {
    Write-Output $dialog.SelectedPath
  }
} finally {
  $form.Dispose()
}
"""
    flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
    result = subprocess.run(
        ["powershell", "-NoProfile", "-STA", "-ExecutionPolicy", "Bypass", "-Command", script],
        capture_output=True,
        text=True,
        timeout=_PICK_TIMEOUT_SEC,
        creationflags=flags,
    )
    if result.returncode != 0:
        raise RuntimeError((result.stderr or result.stdout or "powershell failed").strip()[:300])
    return _normalize_picked(result.stdout)


def _pick_zenity(initial: str | None, prompt: str) -> str | None:
    zenity = shutil.which("zenity")
    if not zenity:
        raise RuntimeError("folder dialog is not available")
    args = [zenity, "--file-selection", "--directory", f"--title={prompt}"]
    if initial and Path(initial).is_dir():
        args.append(f"--filename={initial}")
    result = subprocess.run(args, capture_output=True, text=True, timeout=_PICK_TIMEOUT_SEC)
    if result.returncode != 0:
        return None
    return _normalize_picked(result.stdout)


def pick_directory(initial: str | None = None, prompt: str = "Select folder") -> str | None:
    if not _PICK_LOCK.acquire(blocking=False):
        raise RuntimeError("folder dialog already open")
    try:
        if sys.platform == "darwin":
            return _pick_macos(initial, prompt)
        if sys.platform == "win32":
            return _pick_windows(initial, prompt)
        return _pick_zenity(initial, prompt)
    finally:
        _PICK_LOCK.release()

