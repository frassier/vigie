"""Alarm changes in the timeline (SPEC §4.10): armed, disarmed, triggered.

Vigie only listens to the alarm panels picked in its options; it never controls them.
"""

from __future__ import annotations

from collections.abc import Callable
from datetime import datetime, tzinfo

from homeassistant.core import Event, EventStateChangedData, HomeAssistant, State, callback
from homeassistant.helpers.event import async_track_state_change_event

from .store import Store

# "arming", "pending" and "disarming" only lead to one of these
SHOWN = {
    "disarmed",
    "armed_home",
    "armed_away",
    "armed_night",
    "armed_vacation",
    "armed_custom_bypass",
    "triggered",
}


class AlarmLog:
    def __init__(
        self,
        hass: HomeAssistant,
        store: Store,
        entities: list[str],
        tz: tzinfo,
        on_alarm: Callable[[dict], None],
    ) -> None:
        self.hass, self.store, self.entities, self.tz = hass, store, entities, tz
        self._on_alarm = on_alarm
        self._last: dict[str, str] = {}  # entity -> its last real state

    @callback
    def async_start(self) -> Callable[[], None]:
        """Listen. The current state is only the starting point: when it began isn't known."""
        for e in self.entities:
            st = self.hass.states.get(e)
            if st and st.state in SHOWN:
                self._last[e] = st.state
        return async_track_state_change_event(self.hass, self.entities, self._changed)

    async def _changed(self, event: Event[EventStateChangedData]) -> None:
        st = event.data["new_state"]
        if st is None or st.state not in SHOWN:
            return
        before = self._last.get(st.entity_id)
        self._last[st.entity_id] = st.state
        if before is None or before == st.state:  # back from "unavailable", or an attribute
            return
        ts = int(st.last_changed.timestamp())
        day = datetime.fromtimestamp(ts, self.tz).strftime("%Y-%m-%d")
        who = await self._who(st)
        row = await self.store.call("alarm_add", st.entity_id, ts, day, st.state, who)
        self._on_alarm(row)

    async def _who(self, st: State) -> str | None:
        """The panel's own answer (a code's name), else the Home Assistant user."""
        if by := st.attributes.get("changed_by"):
            return str(by)[:60]
        if st.context.user_id and (u := await self.hass.auth.async_get_user(st.context.user_id)):
            return u.name
        return None

    def present(self, row: dict) -> dict:
        st = self.hass.states.get(row["entity_id"])
        return {
            "id": row["id"],
            "ts": row["ts"],
            "day": row["day"],
            "time": datetime.fromtimestamp(row["ts"], self.tz).strftime("%H:%M"),
            "state": row["state"],
            "name": st.name if st else row["entity_id"].partition(".")[2],
            "who": row["who"],
        }
