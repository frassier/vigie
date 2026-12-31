"""Shared fixtures. pytest-homeassistant loads automatically and enables custom integrations."""

from __future__ import annotations

import os
import shutil
from pathlib import Path

import pytest
from pytest_homeassistant.common import MockConfigEntry

from custom_components.vigie.const import (
    CONF_CACHE_DIR,
    CONF_CAMERAS,
    CONF_LOCATIONS,
    CONF_MEDIA_DIR,
    CONF_TRASH_DIR,
    DEFAULT_CAMERAS,
    DEFAULT_LOCATIONS,
    DEFAULT_OPTIONS,
    DOMAIN,
    OPT_BACKGROUND_JOBS,
)

# generated media (devbox). unit_all.sh also runs without it, like GitHub does.
POOL = Path(os.environ.get("VIGIE_TEST_POOL", "/media/.vigie-testpool"))
FIXTURES = Path(__file__).parent / "fixtures"


def sample_clip() -> Path:
    """A small real H.264 clip: from the generated pool (devbox) or the committed fixture."""
    if POOL.is_dir():
        for p in sorted(POOL.glob("cour-day-*-h264-fs.mp4")):
            return p
    return FIXTURES / "clip.mp4"


def sample_still() -> Path:
    if POOL.is_dir():
        for p in sorted(POOL.glob("cour-day-*-still0.jpg")):
            return p
    return FIXTURES / "still.jpg"


@pytest.fixture
def media(tmp_path: Path) -> dict[str, Path]:
    root = tmp_path / "reolink"
    d = {"root": root, "sorted": root / "sorted", "trash": root / "trash", "cache": root / ".cache" / "vigie"}
    d["sorted"].mkdir(parents=True)
    return d


def put(media: dict[str, Path], *names: str) -> None:
    for n in names:
        src = sample_still() if n.lower().endswith((".jpg", ".jpeg")) else sample_clip()
        shutil.copyfile(src, media["sorted"] / n)


@pytest.fixture
def entry(hass, media, tmp_path) -> MockConfigEntry:
    # Each test gets its own config dir: the index lives in <config>/vigie/index.db and the
    # fixture's default config dir is shared between tests.
    (tmp_path / "config").mkdir()
    hass.config.config_dir = str(tmp_path / "config")
    hass.config.allowlist_external_dirs = {str(media["root"])}
    e = MockConfigEntry(
        domain=DOMAIN,
        title="Vigie",
        data={
            CONF_MEDIA_DIR: str(media["sorted"]),
            CONF_TRASH_DIR: str(media["trash"]),
            CONF_CACHE_DIR: str(media["cache"]),
            CONF_CAMERAS: dict(DEFAULT_CAMERAS),
            CONF_LOCATIONS: dict(DEFAULT_LOCATIONS),
        },
        # The backfill loop waits for work for minutes: tests drive it explicitly instead.
        options={**DEFAULT_OPTIONS, OPT_BACKGROUND_JOBS: False},
    )
    e.add_to_hass(hass)
    return e


async def setup(hass, entry) -> None:
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
