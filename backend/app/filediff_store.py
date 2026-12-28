from __future__ import annotations

import json
import threading
import uuid
from pathlib import Path
from typing import Any

from .config import settings

STORE_PATH = Path(settings.filediff_store_path)
_LOCK = threading.Lock()
_PROVIDERS = {"openai", "gigachat", "yandexgpt"}


def _empty() -> dict[str, Any]:
    return {"activeProviderId": None, "activeModel": None, "providers": []}


def _read_unlocked() -> dict[str, Any]:
    if not STORE_PATH.is_file():
        return _empty()
    try:
        data = json.loads(STORE_PATH.read_text(encoding="utf-8"))
    except Exception:
        return _empty()
    if not isinstance(data, dict):
        return _empty()
    providers = data.get("providers")
    if not isinstance(providers, list):
        providers = []
    return {
        "activeProviderId": data.get("activeProviderId"),
        "activeModel": data.get("activeModel"),
        "providers": [item for item in providers if isinstance(item, dict) and item.get("id")],
    }


def _write_unlocked(data: dict[str, Any]) -> None:
    STORE_PATH.parent.mkdir(parents=True, exist_ok=True)
    tmp = STORE_PATH.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    tmp.replace(STORE_PATH)


def _normalize_provider(raw: str | None) -> str:
    value = (raw or "openai").strip().lower() or "openai"
    if value in {"lmstudio", "lm-studio", "deepseek", "openrouter"}:
        return "openai"
    if value in {"sber", "sberbank"}:
        return "gigachat"
    if value in {"yandex", "yandex-gpt"}:
        return "yandexgpt"
    if value not in _PROVIDERS:
        raise ValueError("provider must be openai, gigachat or yandexgpt")
    return value


def _clean_models(values: Any) -> list[str]:
    names: list[str] = []
    seen: set[str] = set()
    for item in values or []:
        name = str(item or "").strip()
        if not name or name in seen:
            continue
        seen.add(name)
        names.append(name)
    return names


def _mask_key(api_key: str) -> str | None:
    key = (api_key or "").strip()
    if not key:
        return None
    if len(key) <= 4:
        return "****"
    return f"****{key[-4:]}"


def public_provider(item: dict[str, Any]) -> dict[str, Any]:
    api_key = str(item.get("apiKey") or "")
    return {
        "id": item.get("id"),
        "name": item.get("name") or item.get("provider") or "API",
        "provider": item.get("provider") or "openai",
        "baseUrl": item.get("baseUrl") or "",
        "apiKeySet": bool(api_key.strip()),
        "apiKeyHint": _mask_key(api_key),
        "models": _clean_models(item.get("models")),
        "gigachatScope": item.get("gigachatScope") or "GIGACHAT_API_PERS",
        "gigachatClientId": item.get("gigachatClientId") or "",
        "yandexFolderId": item.get("yandexFolderId") or "",
    }


def _seed_from_env_unlocked(data: dict[str, Any]) -> dict[str, Any]:
    if data["providers"] or STORE_PATH.is_file():
        return data
    provider = _normalize_provider(settings.filediff_provider)
    api_key = (settings.filediff_api_key or "").strip()
    if provider != "openai" and api_key == "lm-studio":
        api_key = ""
    model = (settings.filediff_model or "").strip()
    item = {
        "id": str(uuid.uuid4()),
        "name": {
            "openai": "LM Studio / OpenAI",
            "gigachat": "GigaChat",
            "yandexgpt": "YandexGPT",
        }.get(provider, "API"),
        "provider": provider,
        "baseUrl": (settings.filediff_base_url or "").strip(),
        "apiKey": api_key,
        "models": [model] if model else [],
        "gigachatScope": settings.filediff_gigachat_scope or "GIGACHAT_API_PERS",
        "gigachatClientId": settings.filediff_gigachat_client_id or "",
        "yandexFolderId": settings.filediff_yandex_folder_id or "",
    }
    data = {
        "activeProviderId": item["id"],
        "activeModel": model or None,
        "providers": [item],
    }
    _write_unlocked(data)
    return data


def load_store() -> dict[str, Any]:
    with _LOCK:
        data = _read_unlocked()
        return _seed_from_env_unlocked(data)


def save_store(data: dict[str, Any]) -> dict[str, Any]:
    with _LOCK:
        _write_unlocked(data)
        return data


def list_public() -> dict[str, Any]:
    data = load_store()
    return {
        "activeProviderId": data.get("activeProviderId"),
        "activeModel": data.get("activeModel"),
        "providers": [public_provider(item) for item in data["providers"]],
    }


def get_provider(provider_id: str) -> dict[str, Any] | None:
    data = load_store()
    for item in data["providers"]:
        if str(item.get("id")) == str(provider_id):
            return item
    return None


def get_active() -> tuple[dict[str, Any] | None, str | None]:
    data = load_store()
    active_id = data.get("activeProviderId")
    active_model = (data.get("activeModel") or "").strip() or None
    if active_id:
        for item in data["providers"]:
            if str(item.get("id")) == str(active_id):
                models = _clean_models(item.get("models"))
                if active_model and active_model not in models and models:
                    active_model = models[0]
                elif not active_model and models:
                    active_model = models[0]
                return item, active_model
    if data["providers"]:
        item = data["providers"][0]
        models = _clean_models(item.get("models"))
        return item, (models[0] if models else active_model)
    return None, active_model


def _apply_fields(item: dict[str, Any], payload: dict[str, Any], *, keep_key: bool) -> dict[str, Any]:
    if "name" in payload and payload.get("name") is not None:
        item["name"] = str(payload.get("name") or "").strip() or item.get("name") or "API"
    if "provider" in payload and payload.get("provider") is not None:
        item["provider"] = _normalize_provider(str(payload.get("provider")))
    if "baseUrl" in payload and payload.get("baseUrl") is not None:
        item["baseUrl"] = str(payload.get("baseUrl") or "").strip()
    if "gigachatScope" in payload and payload.get("gigachatScope") is not None:
        item["gigachatScope"] = str(payload.get("gigachatScope") or "").strip() or "GIGACHAT_API_PERS"
    if "gigachatClientId" in payload and payload.get("gigachatClientId") is not None:
        item["gigachatClientId"] = str(payload.get("gigachatClientId") or "").strip()
    if "yandexFolderId" in payload and payload.get("yandexFolderId") is not None:
        item["yandexFolderId"] = str(payload.get("yandexFolderId") or "").strip()
    if "models" in payload and payload.get("models") is not None:
        item["models"] = _clean_models(payload.get("models"))
    incoming_key = payload.get("apiKey")
    if incoming_key is not None:
        key = str(incoming_key).strip()
        if key and not key.startswith("****"):
            item["apiKey"] = key
        elif not keep_key:
            item["apiKey"] = key
    item.setdefault("apiKey", "")
    item.setdefault("models", [])
    item.setdefault("baseUrl", "")
    item.setdefault("provider", "openai")
    item.setdefault("name", "API")
    return item


def create_provider_entry(payload: dict[str, Any]) -> dict[str, Any]:
    data = load_store()
    item = {
        "id": str(uuid.uuid4()),
        "name": "API",
        "provider": "openai",
        "baseUrl": "",
        "apiKey": "",
        "models": [],
        "gigachatScope": "GIGACHAT_API_PERS",
        "gigachatClientId": "",
        "yandexFolderId": "",
    }
    _apply_fields(item, payload, keep_key=False)
    if not str(item.get("name") or "").strip() or item.get("name") == "API":
        item["name"] = {
            "openai": "OpenAI-compatible",
            "gigachat": "GigaChat",
            "yandexgpt": "YandexGPT",
        }.get(item["provider"], "API")
    data["providers"].append(item)
    if not data.get("activeProviderId"):
        data["activeProviderId"] = item["id"]
        models = _clean_models(item.get("models"))
        data["activeModel"] = models[0] if models else None
    save_store(data)
    return item


def update_provider_entry(provider_id: str, payload: dict[str, Any]) -> dict[str, Any]:
    data = load_store()
    for index, item in enumerate(data["providers"]):
        if str(item.get("id")) != str(provider_id):
            continue
        updated = dict(item)
        _apply_fields(updated, payload, keep_key=True)
        data["providers"][index] = updated
        if str(data.get("activeProviderId")) == str(provider_id):
            models = _clean_models(updated.get("models"))
            active_model = (data.get("activeModel") or "").strip()
            if active_model not in models:
                data["activeModel"] = models[0] if models else None
        save_store(data)
        return updated
    raise KeyError(provider_id)


def delete_provider_entry(provider_id: str) -> None:
    data = load_store()
    next_providers = [item for item in data["providers"] if str(item.get("id")) != str(provider_id)]
    if len(next_providers) == len(data["providers"]):
        raise KeyError(provider_id)
    data["providers"] = next_providers
    if str(data.get("activeProviderId")) == str(provider_id):
        if next_providers:
            data["activeProviderId"] = next_providers[0]["id"]
            models = _clean_models(next_providers[0].get("models"))
            data["activeModel"] = models[0] if models else None
        else:
            data["activeProviderId"] = None
            data["activeModel"] = None
    save_store(data)


def add_model(provider_id: str, model: str) -> dict[str, Any]:
    name = (model or "").strip()
    if not name:
        raise ValueError("model is required")
    item = get_provider(provider_id)
    if item is None:
        raise KeyError(provider_id)
    models = _clean_models(list(item.get("models") or []) + [name])
    return update_provider_entry(provider_id, {"models": models})


def remove_model(provider_id: str, model: str) -> dict[str, Any]:
    item = get_provider(provider_id)
    if item is None:
        raise KeyError(provider_id)
    target = (model or "").strip()
    models = [name for name in _clean_models(item.get("models")) if name != target]
    return update_provider_entry(provider_id, {"models": models})


def set_active(provider_id: str, model: str | None = None) -> dict[str, Any]:
    data = load_store()
    item = next((row for row in data["providers"] if str(row.get("id")) == str(provider_id)), None)
    if item is None:
        raise KeyError(provider_id)
    models = _clean_models(item.get("models"))
    chosen = (model or "").strip() or (models[0] if models else "")
    if chosen and chosen not in models:
        models.append(chosen)
        item["models"] = models
    data["activeProviderId"] = item["id"]
    data["activeModel"] = chosen or None
    save_store(data)
    return data


def replace_models(provider_id: str, models: list[str], *, keep_manual: bool = True) -> dict[str, Any]:
    item = get_provider(provider_id)
    if item is None:
        raise KeyError(provider_id)
    merged = _clean_models(models)
    if keep_manual:
        for name in _clean_models(item.get("models")):
            if name not in merged:
                merged.append(name)
    return update_provider_entry(provider_id, {"models": merged})
