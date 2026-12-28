from __future__ import annotations

from abc import ABC, abstractmethod


class BaseProvider(ABC):
    """Common interface for file-compare model backends."""

    @abstractmethod
    async def complete_json(self, system: str, user: str) -> tuple[str, dict]:
        """Send a chat request and return (text, usage_stats)."""

    @abstractmethod
    async def list_models(self) -> list[str]:
        """Return model ids available for this provider."""
