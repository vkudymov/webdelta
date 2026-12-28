from __future__ import annotations

from typing import Any

import httpx

from ..base import BaseProvider

_API_BASE = "https://ai.api.cloud.yandex.net"
_FALLBACK_MODELS = ["yandexgpt-5-lite", "yandexgpt-5.1", "yandexgpt"]


def _auth_header(api_key: str) -> str:
    key = (api_key or "").strip()
    if not key:
        raise ValueError("FILEDIFF_API_KEY is empty (YandexGPT API key or IAM token)")
    if key.lower().startswith("api-key ") or key.lower().startswith("bearer "):
        return key
    if key.startswith("t1."):
        return f"Bearer {key}"
    return f"Api-Key {key}"


def _int_tokens(value: Any) -> int:
    try:
        return int(value or 0)
    except (TypeError, ValueError):
        return 0


class YandexGPTProvider(BaseProvider):
    """YandexGPT Foundation Models completion API (not OpenAI-compatible)."""

    def __init__(
        self,
        api_key: str,
        model: str,
        *,
        folder_id: str,
        base_url: str = "",
        timeout: float = 120.0,
        verify_ssl: bool = True,
        ca_bundle: str = "",
    ):
        folder = (folder_id or "").strip()
        if not folder:
            raise ValueError("FILEDIFF_YANDEX_FOLDER_ID is required for YandexGPT")
        self.api_key = api_key
        self.folder_id = folder
        self.model = (model or "yandexgpt-5-lite").strip() or "yandexgpt-5-lite"
        self.timeout = timeout
        root = (base_url or _API_BASE).rstrip("/")
        if root.endswith("/foundationModels/v1/completion"):
            self.completion_url = root
        else:
            self.completion_url = f"{root}/foundationModels/v1/completion"
        bundle = (ca_bundle or "").strip()
        self._verify: bool | str = False if not verify_ssl else (bundle or True)

    def _model_uri(self) -> str:
        model = self.model
        if model.startswith("gpt://") or model.startswith("ds://"):
            return model
        return f"gpt://{self.folder_id}/{model}"

    def _client(self, timeout: float | None = None) -> httpx.AsyncClient:
        return httpx.AsyncClient(timeout=timeout or self.timeout, verify=self._verify)

    async def complete_json(self, system: str, user: str) -> tuple[str, dict]:
        body = {
            "modelUri": self._model_uri(),
            "completionOptions": {"stream": False, "temperature": 0, "maxTokens": "4000"},
            "messages": [
                {"role": "system", "text": system},
                {"role": "user", "text": user},
            ],
        }
        headers = {
            "Authorization": _auth_header(self.api_key),
            "Content-Type": "application/json",
            "x-folder-id": self.folder_id,
        }
        async with self._client() as client:
            response = await client.post(self.completion_url, headers=headers, json=body)
        if response.status_code >= 400:
            raise RuntimeError(f"YandexGPT completion failed: HTTP {response.status_code} {response.text[:200]}")
        payload: dict[str, Any] = response.json()
        result = payload.get("result") or payload
        alternatives = result.get("alternatives") or []
        message = (alternatives[0] or {}).get("message") if alternatives else {}
        text = str((message or {}).get("text") or (message or {}).get("content") or "").strip()
        usage = result.get("usage") or {}
        stats = {
            "promptTokens": _int_tokens(usage.get("inputTextTokens") or usage.get("prompt_tokens")),
            "completionTokens": _int_tokens(usage.get("completionTokens") or usage.get("completion_tokens")),
        }
        return text, stats

    async def list_models(self) -> list[str]:
        _auth_header(self.api_key)
        names = list(_FALLBACK_MODELS)
        if self.model and self.model not in names:
            names.insert(0, self.model)
        return names
