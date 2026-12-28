from __future__ import annotations

from .base import BaseProvider
from .providers.gigachat import GigaChatProvider
from .providers.openai import OpenAIProvider
from .providers.yandexgpt import YandexGPTProvider

_OPENAI_ALIASES = {"openai", "lmstudio", "lm-studio", "deepseek", "openrouter"}
_GIGACHAT_ALIASES = {"gigachat", "sber", "sberbank"}
_YANDEX_ALIASES = {"yandexgpt", "yandex", "yandex-gpt"}


def create_provider(
    provider_type: str,
    *,
    base_url: str = "",
    api_key: str = "",
    model: str = "",
    timeout: float = 120.0,
    gigachat_scope: str = "GIGACHAT_API_PERS",
    gigachat_client_id: str = "",
    yandex_folder_id: str = "",
    verify_ssl: bool = True,
    ca_bundle: str = "",
) -> BaseProvider:
    kind = (provider_type or "openai").strip().lower() or "openai"
    if kind in _OPENAI_ALIASES:
        return OpenAIProvider(
            base_url=base_url or "http://127.0.0.1:1234/v1",
            api_key=api_key or "lm-studio",
            model=model,
            timeout=timeout,
        )
    if kind in _GIGACHAT_ALIASES:
        return GigaChatProvider(
            api_key=api_key,
            model=model,
            client_id=gigachat_client_id,
            scope=gigachat_scope,
            base_url=base_url,
            timeout=timeout,
            verify_ssl=verify_ssl,
            ca_bundle=ca_bundle,
        )
    if kind in _YANDEX_ALIASES:
        return YandexGPTProvider(
            api_key=api_key,
            model=model,
            folder_id=yandex_folder_id,
            base_url=base_url,
            timeout=timeout,
            verify_ssl=verify_ssl,
            ca_bundle=ca_bundle,
        )
    raise ValueError(f"Unknown FILEDIFF_PROVIDER: {provider_type}")
