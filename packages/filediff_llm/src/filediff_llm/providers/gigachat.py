from __future__ import annotations

import asyncio
import base64
import time
import uuid
from typing import Any

import httpx

from ..base import BaseProvider

_OAUTH_URL = "https://ngw.devices.sberbank.ru:9443/api/v2/oauth"
_API_BASE = "https://api.giga.chat/v1"
_FALLBACK_MODELS = ["GigaChat", "GigaChat-Pro", "GigaChat-Max"]


def _basic_credentials(api_key: str, client_id: str) -> str:
    key = (api_key or "").strip()
    cid = (client_id or "").strip()
    if not key:
        raise ValueError("FILEDIFF_API_KEY is empty (GigaChat Authorization key)")
    if cid:
        raw = f"{cid}:{key}".encode("utf-8")
        return base64.b64encode(raw).decode("ascii")
    if ":" in key and not key.endswith("="):
        return base64.b64encode(key.encode("utf-8")).decode("ascii")
    return key


def _verify_arg(verify_ssl: bool, ca_bundle: str) -> bool | str:
    if not verify_ssl:
        return False
    bundle = (ca_bundle or "").strip()
    return bundle or True


class GigaChatProvider(BaseProvider):
    """Sber GigaChat: OAuth access token, then OpenAI-like /chat/completions."""

    def __init__(
        self,
        api_key: str,
        model: str,
        *,
        client_id: str = "",
        scope: str = "GIGACHAT_API_PERS",
        base_url: str = "",
        timeout: float = 120.0,
        verify_ssl: bool = True,
        ca_bundle: str = "",
    ):
        self.api_key = api_key
        self.client_id = client_id
        self.scope = (scope or "GIGACHAT_API_PERS").strip() or "GIGACHAT_API_PERS"
        self.model = (model or "GigaChat").strip() or "GigaChat"
        self.timeout = timeout
        self.base_url = (base_url or _API_BASE).rstrip("/")
        if self.base_url.endswith("/v1"):
            pass
        elif "giga.chat" in self.base_url or "gigachat" in self.base_url:
            self.base_url = self.base_url.rstrip("/") + "/v1"
        self._verify = _verify_arg(verify_ssl, ca_bundle)
        self._token = ""
        self._token_expires_at = 0.0
        self._lock = asyncio.Lock()

    def _client(self, timeout: float | None = None) -> httpx.AsyncClient:
        return httpx.AsyncClient(timeout=timeout or self.timeout, verify=self._verify)

    async def _access_token(self) -> str:
        now = time.time()
        if self._token and now < self._token_expires_at - 60:
            return self._token
        async with self._lock:
            now = time.time()
            if self._token and now < self._token_expires_at - 60:
                return self._token
            headers = {
                "Content-Type": "application/x-www-form-urlencoded",
                "Accept": "application/json",
                "RqUID": str(uuid.uuid4()),
                "Authorization": f"Basic {_basic_credentials(self.api_key, self.client_id)}",
            }
            async with self._client(timeout=20.0) as client:
                response = await client.post(_OAUTH_URL, headers=headers, data={"scope": self.scope})
            if response.status_code >= 400:
                raise RuntimeError(f"GigaChat OAuth failed: HTTP {response.status_code} {response.text[:200]}")
            payload = response.json()
            token = str(payload.get("access_token") or "").strip()
            if not token:
                raise RuntimeError("GigaChat OAuth returned no access_token")
            expires_at = payload.get("expires_at")
            try:
                exp = float(expires_at)
            except (TypeError, ValueError):
                exp = 0.0
            if exp > 1e12:
                exp = exp / 1000.0
            if exp <= now:
                exp = now + 25 * 60
            self._token = token
            self._token_expires_at = exp
            return token

    async def complete_json(self, system: str, user: str) -> tuple[str, dict]:
        token = await self._access_token()
        body = {
            "model": self.model,
            "temperature": 0,
            "stream": False,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
        }
        headers = {
            "Authorization": f"Bearer {token}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        }
        async with self._client() as client:
            response = await client.post(f"{self.base_url}/chat/completions", headers=headers, json=body)
        if response.status_code >= 400:
            raise RuntimeError(f"GigaChat chat failed: HTTP {response.status_code} {response.text[:200]}")
        payload: dict[str, Any] = response.json()
        choices = payload.get("choices") or []
        message = (choices[0] or {}).get("message") if choices else {}
        text = str((message or {}).get("content") or "").strip()
        usage = payload.get("usage") or {}
        stats = {
            "promptTokens": int(usage.get("prompt_tokens") or 0),
            "completionTokens": int(usage.get("completion_tokens") or 0),
        }
        return text, stats

    async def list_models(self) -> list[str]:
        token = await self._access_token()
        headers = {"Authorization": f"Bearer {token}", "Accept": "application/json"}
        async with self._client(timeout=12.0) as client:
            response = await client.get(f"{self.base_url}/models", headers=headers)
        if response.status_code >= 400:
            return list(_FALLBACK_MODELS)
        payload = response.json()
        names: list[str] = []
        for item in payload.get("data") or []:
            if not isinstance(item, dict):
                continue
            model_id = str(item.get("id") or "").strip()
            if not model_id:
                continue
            kind = str(item.get("type") or "chat").strip().lower()
            if kind and kind != "chat":
                continue
            names.append(model_id)
        return sorted(set(names)) or list(_FALLBACK_MODELS)
