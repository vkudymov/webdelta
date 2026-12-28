from __future__ import annotations

from .config import settings
from .document_text import extract_document_text
from .filediff_prompt import FILEDIFF_SYSTEM_PROMPT
from .filediff_store import get_active, get_provider, replace_models
from .results_store import read_attachment_bytes

_FILE_LIMIT = 12


def _filename(att: dict) -> str:
    raw = str(att.get("filename") or "unnamed").replace("\\", "/").split("/")[-1].strip()
    return raw or "unnamed"


def _attachment_bytes(url: str, att: dict, local_path: str | None, check_name: str | None) -> bytes | None:
    data = att.get("bytes")
    if data:
        return data
    rel = att.get("path") or att.get("storage_path")
    if not rel:
        return None
    found = read_attachment_bytes(url, rel, local_path=local_path, check_name=check_name)
    if found is not None:
        return found
    if local_path and rel.startswith(f"{local_path}/"):
        stripped = rel[len(local_path) + 1 :]
        found = read_attachment_bytes(url, stripped, local_path=local_path, check_name=check_name)
        if found is not None:
            return found
    return read_attachment_bytes(url, rel, check_name=check_name)


def _find(attachments: list[dict], filename: str) -> dict | None:
    target = filename.casefold()
    for att in attachments:
        if _filename(att).casefold() == target:
            return att
    return None


_LMSTUDIO_DEFAULT = "http://127.0.0.1:1234/v1"


def _normalize_base_url(provider: str, raw: str) -> str:
    value = (raw or "").strip()
    kind = (provider or "openai").strip().lower()
    if kind in {"gigachat", "sber", "sberbank", "yandexgpt", "yandex", "yandex-gpt"}:
        if not value or value.rstrip("/") == _LMSTUDIO_DEFAULT:
            return ""
    return value


def _make_provider_from_entry(entry: dict, model: str):
    from filediff_llm import create_provider

    provider = str(entry.get("provider") or "openai")
    api_key = str(entry.get("apiKey") or "").strip()
    if provider not in {"", "openai", "lmstudio", "lm-studio", "deepseek", "openrouter"} and api_key == "lm-studio":
        api_key = ""
    return create_provider(
        provider,
        base_url=_normalize_base_url(provider, str(entry.get("baseUrl") or "")),
        api_key=api_key,
        model=model,
        gigachat_scope=str(entry.get("gigachatScope") or settings.filediff_gigachat_scope),
        gigachat_client_id=str(entry.get("gigachatClientId") or ""),
        yandex_folder_id=str(entry.get("yandexFolderId") or ""),
        verify_ssl=settings.filediff_verify_ssl,
        ca_bundle=settings.filediff_ca_bundle,
    )


def _make_provider(model: str, provider_id: str | None = None):
    entry = get_provider(provider_id) if provider_id else None
    if entry is None:
        entry, active_model = get_active()
        if not model:
            model = active_model or ""
    if entry is None:
        from filediff_llm import create_provider

        api_key = (settings.filediff_api_key or "").strip()
        provider = (settings.filediff_provider or "openai").strip().lower()
        if provider not in {"", "openai", "lmstudio", "lm-studio", "deepseek", "openrouter"} and api_key == "lm-studio":
            api_key = ""
        return create_provider(
            settings.filediff_provider,
            base_url=_normalize_base_url(provider, settings.filediff_base_url),
            api_key=api_key,
            model=model,
            gigachat_scope=settings.filediff_gigachat_scope,
            gigachat_client_id=settings.filediff_gigachat_client_id,
            yandex_folder_id=settings.filediff_yandex_folder_id,
            verify_ssl=settings.filediff_verify_ssl,
            ca_bundle=settings.filediff_ca_bundle,
        )
    return _make_provider_from_entry(entry, model)


def _model_options() -> list[dict]:
    from .filediff_store import list_public

    catalog = list_public()
    options = []
    for item in catalog["providers"]:
        for model in item.get("models") or []:
            options.append(
                {
                    "providerId": item["id"],
                    "providerName": item.get("name") or item.get("provider"),
                    "model": model,
                    "label": f"{item.get('name') or item.get('provider')} / {model}",
                }
            )
    return options


async def filediff_status() -> dict:
    try:
        import filediff_llm  # noqa: F401
    except ImportError:
        return {
            "available": False,
            "models": [],
            "modelOptions": [],
            "defaultModel": None,
            "activeProviderId": None,
            "reason": "package",
        }
    entry, active_model = get_active()
    options = _model_options()
    models = [item["model"] for item in options]
    default = active_model if active_model in models else (models[0] if models else None)
    reason = None
    available = bool(options)
    if entry is not None:
        try:
            probe = _make_provider_from_entry(entry, active_model or "")
            live = await probe.list_models()
            if live and not (entry.get("models") or []):
                replace_models(str(entry["id"]), live, keep_manual=True)
                options = _model_options()
                models = [item["model"] for item in options]
                default = active_model if active_model in models else (models[0] if models else live[0])
                available = True
        except Exception as exc:
            reason = str(exc)[:200]
            available = bool(options)
    elif not options:
        try:
            probe = _make_provider(active_model or "")
            live = await probe.list_models()
            models = live
            default = live[0] if live else None
            available = bool(live)
        except Exception as exc:
            return {
                "available": False,
                "models": [],
                "modelOptions": [],
                "defaultModel": None,
                "activeProviderId": None,
                "reason": str(exc)[:200],
            }
    return {
        "available": available,
        "models": models,
        "modelOptions": options,
        "defaultModel": default,
        "activeProviderId": (entry or {}).get("id") if entry else None,
        "reason": reason,
    }


async def refresh_provider_models(provider_id: str) -> dict:
    entry = get_provider(provider_id)
    if entry is None:
        raise KeyError(provider_id)
    probe = _make_provider_from_entry(entry, "")
    live = await probe.list_models()
    return replace_models(provider_id, live, keep_manual=True)


async def apply_semantic_compare(
    comparison: dict,
    *,
    url: str,
    left: dict,
    right: dict,
    check_name: str | None,
    model: str | None,
    locale: str,
    provider_id: str | None = None,
) -> dict:
    """Replace positional file diffs with meaning alignment. Hash result stays if the model is unavailable."""
    summary = comparison.setdefault("summary", {})
    summary["compareEngine"] = "llm"
    diffs = comparison.setdefault("attachmentDiffs", {})
    modified = list(diffs.get("modified") or [])
    unchanged = list(diffs.get("unchanged") or [])

    try:
        from filediff_llm import JsonlUsageStore, align_and_compare
    except ImportError:
        comparison["filediffError"] = "filediff-llm is not installed"
        return comparison

    chosen = (model or "").strip()
    if not chosen:
        _entry, active_model = get_active()
        chosen = (active_model or settings.filediff_model or "").strip()
    if not chosen:
        try:
            listed = await _make_provider("", provider_id).list_models()
        except Exception as exc:
            comparison["filediffError"] = str(exc)[:300]
            return comparison
        chosen = listed[0] if listed else ""
    if not chosen:
        comparison["filediffError"] = "FILEDIFF_MODEL is empty and no model was selected"
        return comparison

    try:
        provider = _make_provider(chosen, provider_id)
    except Exception as exc:
        comparison["filediffError"] = str(exc)[:300]
        return comparison
    usage = JsonlUsageStore(settings.filediff_usage_path)
    left_path = left.get("localPath") or left.get("local_path")
    right_path = right.get("localPath") or right.get("local_path")
    left_attachments = list(left.get("attachments") or [])
    right_attachments = list(right.get("attachments") or [])

    kept: list[dict] = []
    for index, row in enumerate(modified):
        filename = row.get("filename") or "unnamed"
        if index >= _FILE_LIMIT:
            row["semanticError"] = "file limit reached; hash diff kept"
            kept.append(row)
            continue
        left_att = _find(left_attachments, filename)
        right_att = _find(right_attachments, filename)
        if left_att is None or right_att is None:
            row["semanticError"] = "file bytes were not found for both versions"
            kept.append(row)
            continue
        left_bytes = _attachment_bytes(url, left_att, left_path, check_name)
        right_bytes = _attachment_bytes(url, right_att, right_path, check_name)
        left_text, left_error = extract_document_text(left_bytes, filename)
        right_text, right_error = extract_document_text(right_bytes, filename)
        if not left_text or not right_text:
            row["semanticError"] = "; ".join(item for item in (left_error, right_error) if item) or "no text"
            kept.append(row)
            continue
        try:
            semantic = await align_and_compare(
                left_text,
                right_text,
                filename,
                provider=provider,
                usage=usage,
                locale=locale or "ru",
                system_prompt=FILEDIFF_SYSTEM_PROMPT,
            )
        except Exception as exc:
            row["semanticError"] = str(exc)[:300]
            kept.append(row)
            continue
        row["semantic"] = {
            "summary": semantic["summary"],
            "sameCount": semantic["sameCount"],
            "stats": semantic.get("stats"),
            "pairs": [
                {
                    "left": pair["left"],
                    "right": pair["right"],
                    "relation": pair["relation"],
                    "note": pair["note"],
                }
                for pair in semantic["pairs"]
            ],
        }
        row["semanticError"] = None
        if semantic["material"]:
            row["textDiff"] = None
            kept.append(row)
            continue
        unchanged.append(
            {
                "url": row.get("url") or "",
                "filename": filename,
                "contentType": row.get("contentType"),
                "fileType": row.get("fileType"),
                "size": row.get("newSize") if row.get("newSize") is not None else row.get("oldSize"),
            }
        )

    diffs["modified"] = kept
    diffs["unchanged"] = unchanged
    summary["attachmentsModified"] = len(kept)
    summary["attachmentsUnchanged"] = len(unchanged)
    return comparison
