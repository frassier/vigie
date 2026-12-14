"""The DB thread (SPEC §4.2): a single-thread executor that owns the SQLite connection."""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from typing import Any, TypeVar

from .db import VigieDB

T = TypeVar("T")


class Store:
    def __init__(self, path: str, default_window: int = 60) -> None:
        self._path = path
        self._window = default_window
        self._ex = ThreadPoolExecutor(max_workers=1, thread_name_prefix="vigie_db")
        self.db: VigieDB | None = None

    async def run(self, fn: Callable[..., T], *args: Any) -> T:
        return await asyncio.get_running_loop().run_in_executor(self._ex, fn, *args)

    async def call(self, method: str, *args: Any) -> Any:
        assert self.db is not None
        return await self.run(getattr(self.db, method), *args)

    async def async_open(self) -> None:
        self.db = await self.run(VigieDB, self._path, self._window)

    async def async_close(self) -> None:
        if self.db is not None:
            await self.run(self.db.close)
            self.db = None
        # wait for the DB thread to exit (no lingering threads after unload)
        await asyncio.get_running_loop().run_in_executor(None, self._ex.shutdown, True)
