from __future__ import annotations

import asyncio
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from .export_ui import NextExportStaticFiles
from playwright.async_api import async_playwright

from . import applog
from .config import ROOT_DIR, settings
from .results_dir import get_results_dir
from .results_dir import pick_directory
from .results_dir import public_info as results_dir_info
from .results_dir import set_results_dir
from .agent import build_explainer
from .repository import get_repo
from .filediff_bridge import filediff_status, refresh_provider_models
from .filediff_store import (
    add_model,
    create_provider_entry,
    delete_provider_entry,
    list_public,
    public_provider,
    remove_model,
    set_active,
    update_provider_entry,
)
from .routes_pages import router as pages_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    applog.configure(settings.log_dir)
    repo = await get_repo()
    app.state.repo = repo

    pw = await async_playwright().start()
    channel = settings.playwright_channel.strip()
    if channel:
        browser = await pw.chromium.launch(channel=channel, headless=settings.playwright_headless)
    else:
        browser = await pw.chromium.launch(headless=settings.playwright_headless)
    app.state.playwright = pw
    app.state.browser = browser

    # agent hook (optional)
    app.state.explain_delta = build_explainer()

    try:
        yield
    finally:
        await browser.close()
        await pw.stop()


app = FastAPI(title="WebDelta API", version="2.0.0", lifespan=lifespan)


@app.middleware("http")
async def require_local_api_token(request: Request, call_next):
    expected = settings.webdelta_local_token
    if not expected:
        return await call_next(request)
    path = request.url.path
    if path == "/health" or not path.startswith("/api"):
        return await call_next(request)
    if request.headers.get("x-webdelta-token") != expected:
        return JSONResponse(status_code=401, content={"detail": "Unauthorized"})
    return await call_next(request)


origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(pages_router)


@app.get("/api/filediff")
async def filediff_info():
    return await filediff_status()


@app.get("/api/filediff/providers")
async def filediff_providers():
    return list_public()


@app.post("/api/filediff/providers")
async def filediff_create_provider(payload: dict):
    try:
        item = create_provider_entry(payload or {})
    except ValueError as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)})
    return public_provider(item)


@app.put("/api/filediff/providers/{provider_id}")
async def filediff_update_provider(provider_id: str, payload: dict):
    try:
        item = update_provider_entry(provider_id, payload or {})
    except KeyError:
        return JSONResponse(status_code=404, content={"error": "Provider not found"})
    except ValueError as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)})
    return public_provider(item)


@app.delete("/api/filediff/providers/{provider_id}")
async def filediff_delete_provider(provider_id: str):
    try:
        delete_provider_entry(provider_id)
    except KeyError:
        return JSONResponse(status_code=404, content={"error": "Provider not found"})
    return {"ok": True}


@app.post("/api/filediff/providers/{provider_id}/refresh")
async def filediff_refresh_provider(provider_id: str):
    try:
        item = await refresh_provider_models(provider_id)
    except KeyError:
        return JSONResponse(status_code=404, content={"error": "Provider not found"})
    except Exception as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)[:300]})
    return public_provider(item)


@app.post("/api/filediff/providers/{provider_id}/models")
async def filediff_add_model(provider_id: str, payload: dict):
    try:
        item = add_model(provider_id, str((payload or {}).get("model") or ""))
    except KeyError:
        return JSONResponse(status_code=404, content={"error": "Provider not found"})
    except ValueError as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)})
    return public_provider(item)


@app.delete("/api/filediff/providers/{provider_id}/models")
async def filediff_remove_model(provider_id: str, model: str):
    try:
        item = remove_model(provider_id, model)
    except KeyError:
        return JSONResponse(status_code=404, content={"error": "Provider not found"})
    return public_provider(item)


@app.put("/api/filediff/active")
async def filediff_set_active(payload: dict):
    try:
        set_active(str((payload or {}).get("providerId") or ""), (payload or {}).get("model"))
    except KeyError:
        return JSONResponse(status_code=404, content={"error": "Provider not found"})
    return await filediff_status()


@app.get("/health")
async def health():
    return {"ok": True}


@app.get("/api/storage")
async def storage_info(request: Request):
    configured = request.app.state.repo is not None
    sources = ["results"]
    if configured:
        sources.append("supabase")
    return {
        "supabaseConfigured": configured,
        "sources": sources,
        **results_dir_info(),
    }


@app.put("/api/storage/results-dir")
async def storage_set_results_dir(payload: dict):
    try:
        set_results_dir(str((payload or {}).get("path") or ""))
    except ValueError as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)})
    return results_dir_info()


@app.post("/api/storage/results-dir/browse")
async def storage_browse_results_dir(request: Request):
    locale = str(request.query_params.get("locale") or "ru").lower()
    prompt = "Select snapshots folder" if locale.startswith("en") else "Выберите папку снимков"
    initial = str(get_results_dir())
    try:
        path = await asyncio.to_thread(pick_directory, initial, prompt)
    except Exception as exc:
        return JSONResponse(status_code=400, content={"error": str(exc)[:300]})
    if not path:
        return {"cancelled": True}
    return {"cancelled": False, "path": path}


def _ui_dir() -> Path:
    return ROOT_DIR / "frontend" / "out"


# Portable build only. Dev (`run` / `dev.sh`) leaves this unset and keeps Next on :3000.
if os.environ.get("WEBDELTA_SERVE_UI") == "1" and _ui_dir().is_dir():
    app.mount("/", NextExportStaticFiles(directory=str(_ui_dir()), html=True), name="ui")

