from __future__ import annotations

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(ROOT_DIR / ".env"), str(ROOT_DIR / "backend" / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Server
    host: str = "127.0.0.1"
    port: int = 8000
    cors_origins: str = "http://localhost:3000"
    # Portable Windows launcher sets this so only this session can call /api on loopback.
    webdelta_local_token: str | None = None

    results_dir: str = str(ROOT_DIR / "results")
    log_dir: str = str(ROOT_DIR / "log")

    # Supabase
    supabase_url: str | None = None
    supabase_service_role_key: str | None = None
    supabase_attachments_bucket: str = "attachments"

    # OpenAI
    openai_api_key: str | None = None
    openai_model: str = "gpt-4.1-mini"

    # File meaning compare (optional package filediff-llm). Separate from the page explainer.
    # FILEDIFF_PROVIDER: openai (LM Studio / OpenAI / DeepSeek) | gigachat | yandexgpt
    filediff_provider: str = "openai"
    filediff_base_url: str = "http://127.0.0.1:1234/v1"
    filediff_model: str = ""
    filediff_api_key: str = "lm-studio"
    filediff_usage_path: str = str(ROOT_DIR / "results" / "filediff-usage.jsonl")
    filediff_gigachat_scope: str = "GIGACHAT_API_PERS"
    filediff_gigachat_client_id: str = ""
    filediff_yandex_folder_id: str = ""
    filediff_verify_ssl: bool = True
    filediff_ca_bundle: str = ""
    filediff_store_path: str = str(ROOT_DIR / "filediff-providers.json")

    # Post analyzer (delta explainer): provider switch
    analyzer_provider: str = "openai"  # "openai" | "lmstudio"
    # Only from env (no hardcode): required when analyzer_provider=lmstudio
    post_analyzer_llm_model: str | None = None
    post_analyzer_openai_base_url: str | None = None

    # Playwright. chrome-beta — установленный Google Chrome Beta, его можно
    # исключить в Surfshark как приложение. Пустая строка оставляет встроенный Chromium.
    playwright_channel: str = "chrome-beta"
    playwright_headless: bool = True
    page_timeout_ms: int = 30_000
    attachment_timeout_ms: int = 60_000


settings = Settings()


def _resolve_under_root(p: str) -> str:
    path = Path(p)
    if path.is_absolute():
        return str(path)
    return str((ROOT_DIR / path).resolve())


# Allow relative paths in .env (resolve relative to repo root, not process CWD)
settings.results_dir = _resolve_under_root(settings.results_dir)
settings.log_dir = _resolve_under_root(settings.log_dir)
settings.filediff_usage_path = _resolve_under_root(settings.filediff_usage_path)
if (settings.filediff_ca_bundle or "").strip():
    settings.filediff_ca_bundle = _resolve_under_root(settings.filediff_ca_bundle.strip())
settings.filediff_store_path = _resolve_under_root(settings.filediff_store_path)

