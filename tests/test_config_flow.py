"""Config + options flow (ROADMAP 1.8, SPEC §4.8): every validation error, success, single instance."""

from __future__ import annotations

import os
from unittest.mock import patch

import pytest
from homeassistant import config_entries
from homeassistant.data_entry_flow import FlowResultType
from pytest_homeassistant.common import MockConfigEntry

from custom_components.vigie.const import (
    CONF_CAMERAS,
    CONF_LOCATIONS,
    DOMAIN,
    OPT_RETENTION_DAYS,
    OPT_WATCH_MODE,
)

from .conftest import put, setup


@pytest.fixture
def folders(hass, media, tmp_path):
    (tmp_path / "config").mkdir(exist_ok=True)
    hass.config.config_dir = str(tmp_path / "config")
    hass.config.allowlist_external_dirs = {str(media["root"])}
    return {"media_dir": str(media["sorted"]), "trash_dir": str(media["trash"]),
            "cache_dir": str(media["cache"])}


async def start(hass):
    return await hass.config_entries.flow.async_init(
        DOMAIN, context={"source": config_entries.SOURCE_USER})


@pytest.fixture
def no_setup():
    """Flow tests check the flow only; setup is covered elsewhere (and starts long tasks)."""
    with patch("custom_components.vigie.async_setup_entry", return_value=True) as m:
        yield m


async def test_happy_path(hass, folders, media, no_setup):
    put(media, "Garage_00_20261213100000_cour_person.mp4", "Portail_00_20261213100000_motion.mp4")
    r = await start(hass)
    assert r["type"] is FlowResultType.FORM and r["step_id"] == "user"
    r = await hass.config_entries.flow.async_configure(r["flow_id"], folders)
    assert r["step_id"] == "cameras"
    assert "Garage" in r["description_placeholders"]["found"]
    assert "Portail" in r["description_placeholders"]["found"]
    r = await hass.config_entries.flow.async_configure(
        r["flow_id"], {CONF_CAMERAS: "Garage = cour\nPortail = portail\n# comment\n"})
    assert r["step_id"] == "locations"
    r = await hass.config_entries.flow.async_configure(
        r["flow_id"], {CONF_LOCATIONS: "cour = Cour"})
    assert r["type"] is FlowResultType.CREATE_ENTRY
    assert r["data"][CONF_CAMERAS] == {"Garage": "cour", "Portail": "portail"}
    # a location without a name gets its key as name
    assert r["data"][CONF_LOCATIONS] == {"cour": "Cour", "portail": "portail"}
    assert r["options"][OPT_RETENTION_DAYS] == 30
    await hass.async_block_till_done()
    assert no_setup.called


@pytest.mark.parametrize(
    ("change", "field", "error"),
    [
        ({"media_dir": "/does/not/exist"}, "media_dir", "folder_missing"),
        ({"media_dir": "relative/path"}, "media_dir", "folder_missing"),
        ({"trash_dir": "trash"}, "trash_dir", "folder_not_absolute"),
        ({"cache_dir": "SORTED/.cache"}, "cache_dir", "folder_inside_media"),
        ({"trash_dir": "SORTED"}, "trash_dir", "folder_inside_media"),
        ({"trash_dir": "/nope/nope/trash"}, "trash_dir", "parent_missing"),
    ],
)
async def test_folder_errors(hass, folders, change, field, error):
    data = {**folders, **{k: v.replace("SORTED", folders["media_dir"]) for k, v in change.items()}}
    r = await start(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], data)
    assert r["type"] is FlowResultType.FORM and r["errors"] == {field: error}


async def test_folder_not_allowed(hass, folders):
    hass.config.allowlist_external_dirs = set()
    r = await start(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], folders)
    assert r["errors"] == {"media_dir": "folder_not_allowed"}


async def test_folder_unreadable(hass, folders):
    r = await start(hass)
    with patch("custom_components.vigie.config_flow.os.access",
               side_effect=lambda path, mode: not mode & os.R_OK):  # read denied, write allowed
        r = await hass.config_entries.flow.async_configure(r["flow_id"], folders)
    assert r["errors"] == {"media_dir": "folder_unreadable"}


@pytest.mark.parametrize(
    ("text", "error"),
    [("Garage cour", "bad_mapping"), ("", "empty_mapping"), ("# only a comment", "empty_mapping"),
     ("Garage = Cour Principale", "bad_location_key"), ("= cour", "bad_mapping")],
)
async def test_camera_errors(hass, folders, text, error):
    r = await start(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], folders)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_CAMERAS: text})
    assert r["step_id"] == "cameras" and r["errors"] == {CONF_CAMERAS: error}


async def test_location_errors(hass, folders):
    r = await start(hass)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], folders)
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_CAMERAS: "Garage = cour"})
    r = await hass.config_entries.flow.async_configure(r["flow_id"], {CONF_LOCATIONS: "cour Cour"})
    assert r["errors"] == {CONF_LOCATIONS: "bad_mapping"}
    r = await hass.config_entries.flow.async_configure(
        r["flow_id"], {CONF_LOCATIONS: "Cour Est = Cour"})
    assert r["errors"] == {CONF_LOCATIONS: "bad_location_key"}


async def test_single_instance(hass, folders):
    MockConfigEntry(domain=DOMAIN, data={}).add_to_hass(hass)
    r = await start(hass)
    assert r["type"] is FlowResultType.ABORT and r["reason"] == "single_instance_allowed"


async def test_options_flow_updates_and_reloads(hass, entry, media):
    put(media, "Garage_00_20261213100000_cour_person.mp4")
    await setup(hass, entry)
    r = await hass.config_entries.options.async_init(entry.entry_id)
    assert r["step_id"] == "init"
    defaults = {k.schema: k.default() for k in r["data_schema"].schema if callable(getattr(k, "default", None))}
    r = await hass.config_entries.options.async_configure(r["flow_id"], {
        **defaults, OPT_RETENTION_DAYS: 7, OPT_WATCH_MODE: "polling",
        CONF_CAMERAS: "Garage = cour\nNouvelle = jardin", CONF_LOCATIONS: "cour = Cour",
    })
    assert r["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done(wait_background_tasks=True)
    assert entry.options[OPT_RETENTION_DAYS] == 7
    assert entry.data[CONF_CAMERAS] == {"Garage": "cour", "Nouvelle": "jardin"}
    assert entry.data[CONF_LOCATIONS]["jardin"] == "jardin"
    assert entry.runtime_data.watch_mode == "polling"  # reloaded with the new options
    assert entry.runtime_data.trash.retention_days == 7


async def test_options_flow_errors(hass, entry, media):
    await setup(hass, entry)
    r = await hass.config_entries.options.async_init(entry.entry_id)
    defaults = {k.schema: k.default() for k in r["data_schema"].schema if callable(getattr(k, "default", None))}
    r = await hass.config_entries.options.async_configure(r["flow_id"], {
        **defaults, "trash_dir": defaults["media_dir"] + "/trash", CONF_CAMERAS: "oops"})
    assert r["errors"] == {"trash_dir": "folder_inside_media", CONF_CAMERAS: "bad_mapping"}
