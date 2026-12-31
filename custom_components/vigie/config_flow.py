"""Config and options flow (SPEC §4.8). UI only, no YAML."""

from __future__ import annotations

import os
import re
from typing import Any

import voluptuous as vol
from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlowWithReload,
)
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.selector import (
    BooleanSelector,
    EntitySelector,
    EntitySelectorConfig,
    NumberSelector,
    NumberSelectorConfig,
    NumberSelectorMode,
    SelectSelector,
    SelectSelectorConfig,
    TextSelector,
    TextSelectorConfig,
)

from .const import (
    CONF_CACHE_DIR,
    CONF_CAMERAS,
    CONF_LOCATIONS,
    CONF_MEDIA_DIR,
    CONF_TRASH_DIR,
    DEFAULT_CACHE_DIR,
    DEFAULT_CAMERAS,
    DEFAULT_LOCATIONS,
    DEFAULT_MEDIA_DIR,
    DEFAULT_OPTIONS,
    DEFAULT_TRASH_DIR,
    DOMAIN,
    OPT_AI_DAILY,
    OPT_AI_ENTITY,
    OPT_ALARMS,
    OPT_BACKGROUND_JOBS,
    OPT_CACHE_CAP_GB,
    OPT_DEFAULT_CLIP_S,
    OPT_LINK_TTL_MIN,
    OPT_RECONCILE_MIN,
    OPT_RETENTION_DAYS,
    OPT_SMART_CROP,
    OPT_WATCH_MODE,
    format_mapping,
    parse_mapping,
)

_KEY_RE = re.compile(r"^[a-z0-9_]{1,32}$")
_MULTILINE = TextSelector(TextSelectorConfig(multiline=True))
_AI_ATTACHMENTS = 2  # AITaskEntityFeature.SUPPORT_ATTACHMENTS


def _check_folders(hass: HomeAssistant, media: str, trash: str, cache: str) -> dict[str, str]:
    """Blocking validation (executor). Returns {field: error_key}."""
    errors: dict[str, str] = {}
    media_r = os.path.realpath(media)
    if not os.path.isabs(media) or not os.path.isdir(media):
        errors[CONF_MEDIA_DIR] = "folder_missing"
    elif not os.access(media, os.R_OK | os.X_OK):
        errors[CONF_MEDIA_DIR] = "folder_unreadable"
    elif not hass.config.is_allowed_path(media):
        errors[CONF_MEDIA_DIR] = "folder_not_allowed"
    for key, path in ((CONF_TRASH_DIR, trash), (CONF_CACHE_DIR, cache)):
        if not os.path.isabs(path):
            errors[key] = "folder_not_absolute"
            continue
        real = os.path.realpath(path)
        if real == media_r or real.startswith(media_r + os.sep):
            errors[key] = "folder_inside_media"  # never write into the recordings folder
            continue
        # Vigie creates missing folders: the nearest existing ancestor must be a real,
        # writable folder (not the filesystem root, which means "wrong mount").
        anc = real
        while not os.path.exists(anc):
            anc = os.path.dirname(anc)
        if anc == os.sep or not os.path.isdir(anc):
            errors[key] = "parent_missing"
        elif not os.access(anc, os.W_OK | os.X_OK):
            errors[key] = "folder_not_writable"
    return errors


def _cameras_seen(media: str, limit: int = 20000) -> list[str]:
    """Camera names found in the folder's file names (for the cameras step hint)."""
    seen: dict[str, int] = {}
    try:
        with os.scandir(media) as it:
            for i, e in enumerate(it):
                if i >= limit:
                    break
                m = re.match(r"^(.+?)_\d{2}_\d{14}", e.name)
                if m:
                    seen[m[1]] = seen.get(m[1], 0) + 1
    except OSError:
        return []
    return sorted(seen, key=lambda c: -seen[c])


class VigieConfigFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    def __init__(self) -> None:
        self._data: dict[str, Any] = {}

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> VigieOptionsFlow:
        return VigieOptionsFlow()

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        errors: dict[str, str] = {}
        if user_input is not None:
            errors = await self.hass.async_add_executor_job(
                _check_folders,
                self.hass,
                user_input[CONF_MEDIA_DIR],
                user_input[CONF_TRASH_DIR],
                user_input[CONF_CACHE_DIR],
            )
            if not errors:
                self._data.update(user_input)
                return await self.async_step_cameras()
        schema = vol.Schema(
            {
                vol.Required(CONF_MEDIA_DIR, default=DEFAULT_MEDIA_DIR): str,
                vol.Required(CONF_TRASH_DIR, default=DEFAULT_TRASH_DIR): str,
                vol.Required(CONF_CACHE_DIR, default=DEFAULT_CACHE_DIR): str,
            }
        )
        if user_input:
            schema = self.add_suggested_values_to_schema(schema, user_input)
        return self.async_show_form(step_id="user", data_schema=schema, errors=errors)

    async def async_step_cameras(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        if user_input is not None:
            cams, err = _validate_cameras(user_input[CONF_CAMERAS])
            if err:
                errors[CONF_CAMERAS] = err
            else:
                self._data[CONF_CAMERAS] = cams
                return await self.async_step_locations()
        found = await self.hass.async_add_executor_job(_cameras_seen, self._data[CONF_MEDIA_DIR])
        return self.async_show_form(
            step_id="cameras",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_CAMERAS, default=format_mapping(DEFAULT_CAMERAS)): _MULTILINE,
                }
            ),
            errors=errors,
            description_placeholders={"found": ", ".join(found[:12]) or "—"},
        )

    async def async_step_locations(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        keys = list(dict.fromkeys(self._data[CONF_CAMERAS].values()))
        errors: dict[str, str] = {}
        if user_input is not None:
            locs, err = _validate_locations(user_input[CONF_LOCATIONS], keys)
            if err:
                errors[CONF_LOCATIONS] = err
            else:
                self._data[CONF_LOCATIONS] = locs
                return self.async_create_entry(
                    title="Vigie", data=self._data, options=dict(DEFAULT_OPTIONS)
                )
        default = {k: DEFAULT_LOCATIONS.get(k, k.replace("_", " ").capitalize()) for k in keys}
        return self.async_show_form(
            step_id="locations",
            data_schema=vol.Schema(
                {
                    vol.Required(CONF_LOCATIONS, default=format_mapping(default)): _MULTILINE,
                }
            ),
            errors=errors,
        )


def _validate_cameras(text: str) -> tuple[dict[str, str], str | None]:
    try:
        cams = parse_mapping(text)
    except ValueError:
        return {}, "bad_mapping"
    if not cams:
        return {}, "empty_mapping"
    if any(not _KEY_RE.match(v) for v in cams.values()):
        return {}, "bad_location_key"
    return cams, None


def _validate_locations(text: str, keys: list[str]) -> tuple[dict[str, str], str | None]:
    try:
        locs = parse_mapping(text)
    except ValueError:
        return {}, "bad_mapping"
    for k in keys:  # every location used by a camera needs a name
        locs.setdefault(k, k)
    if any(not _KEY_RE.match(k) for k in locs):
        return {}, "bad_location_key"
    return locs, None


class VigieOptionsFlow(OptionsFlowWithReload):
    """Folders, cameras and locations live in data; everything else in options."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        entry = self.config_entry
        if user_input is not None:
            folders = {
                k: user_input.pop(k) for k in (CONF_MEDIA_DIR, CONF_TRASH_DIR, CONF_CACHE_DIR)
            }
            errors = await self.hass.async_add_executor_job(
                _check_folders,
                self.hass,
                folders[CONF_MEDIA_DIR],
                folders[CONF_TRASH_DIR],
                folders[CONF_CACHE_DIR],
            )
            cams, err = _validate_cameras(user_input.pop(CONF_CAMERAS))
            if err:
                errors[CONF_CAMERAS] = err
            locs, err2 = _validate_locations(user_input.pop(CONF_LOCATIONS), list(cams.values()))
            if err2:
                errors[CONF_LOCATIONS] = err2
            # a cleared picker is absent from the answer
            user_input.setdefault(OPT_ALARMS, [])
            user_input.setdefault(OPT_AI_ENTITY, "")
            if ai := user_input[OPT_AI_ENTITY]:
                st = self.hass.states.get(ai)
                if st and not int(st.attributes.get("supported_features", 0)) & _AI_ATTACHMENTS:
                    errors[OPT_AI_ENTITY] = "ai_no_pictures"
            if not errors:
                self.hass.config_entries.async_update_entry(
                    entry, data={**entry.data, **folders, CONF_CAMERAS: cams, CONF_LOCATIONS: locs}
                )
                user_input[OPT_RETENTION_DAYS] = int(user_input[OPT_RETENTION_DAYS])
                for k in (
                    OPT_LINK_TTL_MIN,
                    OPT_CACHE_CAP_GB,
                    OPT_RECONCILE_MIN,
                    OPT_DEFAULT_CLIP_S,
                    OPT_AI_DAILY,
                ):
                    user_input[k] = int(user_input[k])
                return self.async_create_entry(data=user_input)
        opts = {**DEFAULT_OPTIONS, **entry.options}
        schema = vol.Schema(
            {
                vol.Required(CONF_MEDIA_DIR, default=entry.data[CONF_MEDIA_DIR]): str,
                vol.Required(CONF_TRASH_DIR, default=entry.data[CONF_TRASH_DIR]): str,
                vol.Required(CONF_CACHE_DIR, default=entry.data[CONF_CACHE_DIR]): str,
                vol.Required(
                    CONF_CAMERAS, default=format_mapping(entry.data[CONF_CAMERAS])
                ): _MULTILINE,
                vol.Required(
                    CONF_LOCATIONS, default=format_mapping(entry.data[CONF_LOCATIONS])
                ): _MULTILINE,
                vol.Optional(
                    OPT_ALARMS, description={"suggested_value": opts[OPT_ALARMS]}
                ): EntitySelector(
                    EntitySelectorConfig(domain="alarm_control_panel", multiple=True)
                ),
                vol.Optional(
                    OPT_AI_ENTITY, description={"suggested_value": opts[OPT_AI_ENTITY] or None}
                ): EntitySelector(EntitySelectorConfig(domain="ai_task")),
                vol.Required(OPT_AI_DAILY, default=opts[OPT_AI_DAILY]): NumberSelector(
                    NumberSelectorConfig(min=1, max=2000, step=1, mode=NumberSelectorMode.BOX)
                ),
                vol.Required(OPT_RETENTION_DAYS, default=opts[OPT_RETENTION_DAYS]): NumberSelector(
                    NumberSelectorConfig(
                        min=0,
                        max=3650,
                        step=1,
                        mode=NumberSelectorMode.BOX,
                        unit_of_measurement="d",
                    )
                ),
                vol.Required(OPT_LINK_TTL_MIN, default=opts[OPT_LINK_TTL_MIN]): NumberSelector(
                    NumberSelectorConfig(
                        min=10,
                        max=1440,
                        step=5,
                        mode=NumberSelectorMode.BOX,
                        unit_of_measurement="min",
                    )
                ),
                vol.Required(OPT_CACHE_CAP_GB, default=opts[OPT_CACHE_CAP_GB]): NumberSelector(
                    NumberSelectorConfig(
                        min=1,
                        max=2000,
                        step=1,
                        mode=NumberSelectorMode.BOX,
                        unit_of_measurement="GB",
                    )
                ),
                vol.Required(
                    OPT_BACKGROUND_JOBS, default=opts[OPT_BACKGROUND_JOBS]
                ): BooleanSelector(),
                vol.Required(OPT_SMART_CROP, default=opts[OPT_SMART_CROP]): BooleanSelector(),
                vol.Required(OPT_RECONCILE_MIN, default=opts[OPT_RECONCILE_MIN]): NumberSelector(
                    NumberSelectorConfig(
                        min=1,
                        max=1440,
                        step=1,
                        mode=NumberSelectorMode.BOX,
                        unit_of_measurement="min",
                    )
                ),
                vol.Required(OPT_DEFAULT_CLIP_S, default=opts[OPT_DEFAULT_CLIP_S]): NumberSelector(
                    NumberSelectorConfig(
                        min=5, max=600, step=5, mode=NumberSelectorMode.BOX, unit_of_measurement="s"
                    )
                ),
                vol.Required(OPT_WATCH_MODE, default=opts[OPT_WATCH_MODE]): SelectSelector(
                    SelectSelectorConfig(
                        options=["inotify", "polling"], translation_key="watch_mode"
                    )
                ),
            }
        )
        return self.async_show_form(step_id="init", data_schema=schema, errors=errors)
