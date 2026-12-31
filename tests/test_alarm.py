"""Alarm changes in the timeline (SPEC §4.10)."""

from __future__ import annotations

from homeassistant.core import Context

from custom_components.vigie.const import OPT_ALARMS

from .conftest import put, setup
from .test_websocket import call

PANEL = "alarm_control_panel.maison"


def turn_on(hass, entry, *entities) -> None:
    hass.config_entries.async_update_entry(
        entry, options={**entry.options, OPT_ALARMS: list(entities or [PANEL])}
    )


async def set_state(hass, state: str, **kw) -> None:
    hass.states.async_set(PANEL, state, {"friendly_name": "Maison", **kw.pop("attrs", {})}, **kw)
    await hass.async_block_till_done()


async def test_changes_are_logged_and_pushed(hass, entry, media, hass_ws_client, hass_admin_user):
    turn_on(hass, entry)
    await set_state(hass, "disarmed")
    await setup(hass, entry)
    ws = await hass_ws_client(hass)
    assert (await call(ws, type="vigie/config"))["result"]["alarm"] is True
    assert (await call(ws, type="vigie/subscribe"))["success"]

    await set_state(hass, "arming")  # on its way: not shown
    await set_state(hass, "armed_away", attrs={"changed_by": "Paul"})
    push = (await ws.receive_json())["event"]
    assert push["kind"] == "alarm"
    a = push["alarm"]
    assert (a["state"], a["name"], a["who"]) == ("armed_away", "Maison", "Paul")
    assert len(a["time"]) == 5 and len(a["day"]) == 10

    await set_state(hass, "armed_away", attrs={"changed_by": "Zoe"})  # an attribute only
    await set_state(hass, "unavailable")
    await set_state(hass, "armed_away")  # back, unchanged
    await set_state(hass, "triggered")
    await set_state(hass, "disarmed", context=Context(user_id=hass_admin_user.id))
    r = (await call_skipping_pushes(ws, type="vigie/events"))["result"]
    assert [x["state"] for x in r["alarms"]] == ["disarmed", "triggered", "armed_away"]
    assert r["alarms"][0]["who"] == hass_admin_user.name  # no name from the panel: the HA user


async def call_skipping_pushes(ws, **msg):
    await ws.send_json_auto_id(msg)
    while (r := await ws.receive_json())["type"] == "event":
        pass
    return r


async def test_filters_pages_and_calendar(hass, entry, media, hass_ws_client):
    put(
        media,
        "Garage_00_20261211080000_cour_person.mp4",
        "Garage_00_20261212080000_cour_car.mp4",
        "Garage_00_20261213080000_cour_person.mp4",
    )
    turn_on(hass, entry)
    await setup(hass, entry)
    ws = await hass_ws_client(hass)
    evs = (await call(ws, type="vigie/events"))["result"]["events"]
    store = entry.runtime_data.store
    # one an hour after each event, one before them all, one of a panel that isn't picked
    for e, state in zip(evs, ("disarmed", "armed_night", "triggered"), strict=True):
        await store.call("alarm_add", PANEL, e["ts"] + 3600, e["day"], state, None)
    await store.call("alarm_add", PANEL, evs[-1]["ts"] - 86400, "2026-12-10", "armed_home", None)
    await store.call("alarm_add", "alarm_control_panel.autre", evs[0]["ts"], evs[0]["day"], "disarmed", None)

    async def page(**kw):
        r = (await call(ws, type="vigie/events", **kw))["result"]
        return [e["day"][-2:] for e in r["events"]], [a["state"] for a in r["alarms"]], r

    _, alarms, r = await page(limit=1)  # each change on exactly one page
    assert alarms == ["disarmed"]
    _, alarms, r = await page(limit=1, before=r["next_cursor"])
    assert alarms == ["armed_night"]
    _, alarms, r = await page(limit=1, before=r["next_cursor"])
    assert alarms == ["triggered", "armed_home"] and not r["has_more"]  # the last one: all the rest

    assert (await page(locations=["cour"]))[1] == []  # looking at cameras
    assert (await page(types=["person"]))[1] == []
    days, alarms, _ = await page(types=["person", "alarm"])
    assert days == ["13", "11"] and len(alarms) == 4
    days, alarms, _ = await page(types=["alarm"])
    assert days == [] and len(alarms) == 4
    assert (await page(day_to="2026-12-11"))[1] == ["triggered", "armed_home"]

    span = {"from": "2026-12-01", "to": "2026-12-31"}
    r = await call(ws, type="vigie/days", **span)
    assert r["result"]["days"] == {f"2026-12-{d}": n for d, n in ((10, 1), (11, 2), (12, 2), (13, 2))}
    r = await call(ws, type="vigie/days", types=["alarm"], **span)
    assert sum(r["result"]["days"].values()) == 4


async def test_off_by_default(hass, entry, media, hass_ws_client):
    await setup(hass, entry)
    assert entry.runtime_data.alarm is None
    ws = await hass_ws_client(hass)
    assert (await call(ws, type="vigie/config"))["result"]["alarm"] is False
    assert (await call(ws, type="vigie/events"))["result"]["alarms"] == []
