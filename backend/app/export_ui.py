from __future__ import annotations

import stat

import anyio
from starlette.staticfiles import StaticFiles


class NextExportStaticFiles(StaticFiles):
    """Serve Next.js `output: export` pages (e.g. webllm-test.html) at /webllm-test."""

    async def get_response(self, path: str, scope):
        if (
            self.html
            and path
            and path not in {".", ".."}
            and not path.endswith(".html")
            and "/" not in path
        ):
            full_path, stat_result = await anyio.to_thread.run_sync(self.lookup_path, f"{path}.html")
            if stat_result and stat.S_ISREG(stat_result.st_mode):
                return self.file_response(full_path, stat_result, scope)
        return await super().get_response(path, scope)