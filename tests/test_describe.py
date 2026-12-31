"""AI descriptions (SPEC §4.11), through Home Assistant's real AI Task service and a fake AI."""

from __future__ import annotations

import time
from datetime import datetime, timedelta

import pytest
from homeassistant.components import ai_task
from homeassistant.components.ai_task.const import DATA_COMPONENT
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.setup import async_setup_component
from PIL import Image

from custom_components.vigie import describe
from custom_components.vigie.const import OPT_AI_DAILY, OPT_AI_ENTITY, OPT_ALARMS
from custom_components.vigie.describe import clean, pick

from .conftest import put, setup
from .test_websocket import call

AI = "ai_task.fake"
F = ai_task.AITaskEntityFeature


class FakeAI(ai_task.AITaskEntity):
    entity_id = AI
    _attr_supported_features = F.GENERATE_DATA | F.SUPPORT_ATTACHMENTS

    def __init__(self) -> None:
        self.tasks: list = []
        self.sizes: list = []
        self.answer: str | Exception = ' "Une personne en manteau rouge\nmarche vers la porte."'

    async def _async_generate_data(self, task, chat_log):
        self.tasks.append(task)
        self.sizes.append([Image.open(a.path).size for a in task.attachments])
        if isinstance(self.answer, Exception):
            raise self.answer
        return ai_task.GenDataTaskResult(conversation_id="x", data=self.answer)


@pytest.fixture
async def ai(hass, entry, monkeypatch):
    monkeypatch.setattr(describe, "SETTLE", 0.0)
    assert await async_setup_component(hass, "homeassistant", {})
    assert await async_setup_component(hass, "ai_task", {})
    fake = FakeAI()
    await hass.data[DATA_COMPONENT].async_add_entities([fake])
    hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_AI_ENTITY: AI})
    return fake


def name(entry, ago_s: int, tail: str, cam: str = "Garage") -> str:
    at = datetime.now(entry.runtime_data.tz) - timedelta(seconds=ago_s)
    return f"{cam}_00_{at:%Y%m%d%H%M%S}_{tail}"


async def arrive(hass, entry, media, *names) -> None:
    put(media, *names)
    await entry.runtime_data.indexer._index_names(set(names))
    await hass.async_block_till_done()


async def on_since(entry, ago_s: int) -> None:
    await entry.runtime_data.store.call("set_meta", "describe_since", str(int(time.time()) - ago_s))


async def test_a_new_event_gets_its_sentence(hass, entry, media, ai, hass_ws_client):
    hass.config.language = "fr"
    await setup(hass, entry)
    await on_since(entry, 300)
    d = entry.runtime_data.describer
    clip = name(entry, 60, "cour_person.mp4")
    stills = [name(entry, 60 - i, "cour_person.jpg") for i in range(5)]
    old = name(entry, 3600, "cour_car.mp4", "Terrasse")  # from before it was turned on
    await arrive(hass, entry, media, clip, *stills, old)
    ws = await hass_ws_client(hass)
    assert (await call(ws, type="vigie/subscribe"))["success"]

    assert await d.async_round() == 0.0
    # the clip's own updates (duration…) may come first
    while "description" not in (push := (await ws.receive_json())["event"]).get("event", {}):
        assert push["kind"] in ("added", "updated", "index")
    text = "Une personne en manteau rouge marche vers la porte."
    assert push["event"]["description"] == text
    task = ai.tasks[0]
    assert "Cour" in task.instructions and "person" in task.instructions
    assert '"fr"' in task.instructions
    assert ai.sizes == [[(1280, 720)] * 3]  # three of its five pictures, resized

    assert await d.async_round() == describe.IDLE  # once per event, and never the old one
    assert len(ai.tasks) == 1


async def test_a_clip_without_pictures_sends_its_frame(hass, entry, media, ai):
    await setup(hass, entry)
    await on_since(entry, 300)
    await arrive(hass, entry, media, name(entry, 60, "cour_person.mp4"))
    await entry.runtime_data.describer.async_round()
    assert len(ai.sizes) == 1 and len(ai.sizes[0]) == 1


async def test_waits_for_the_other_pictures(hass, entry, media, ai, monkeypatch):
    monkeypatch.setattr(describe, "SETTLE", 20.0)
    await setup(hass, entry)
    await on_since(entry, 300)
    await arrive(hass, entry, media, name(entry, 60, "cour_person.mp4"))
    assert 19 < await entry.runtime_data.describer.async_round() <= 20
    assert ai.tasks == []


async def test_daily_limit(hass, entry, media, ai):
    hass.config_entries.async_update_entry(entry, options={**entry.options, OPT_AI_DAILY: 1})
    await setup(hass, entry)
    await on_since(entry, 900)
    await arrive(hass, entry, media, name(entry, 60, "cour_person.mp4"), name(entry, 300, "cour_car.mp4"))
    d = entry.runtime_data.describer
    await d.async_round()
    assert await d.async_round() == describe.IDLE
    assert len(ai.tasks) == 1


async def test_failures_back_off_then_give_up(hass, entry, media, ai):
    await setup(hass, entry)
    await on_since(entry, 300)
    await arrive(hass, entry, media, name(entry, 60, "cour_person.mp4"))
    d = entry.runtime_data.describer
    ai.answer = RuntimeError("quota exceeded")
    for n in range(1, describe.TRIES + 1):
        d._not_before = 0.0
        await d.async_round()
        assert len(ai.tasks) == n
        if n < describe.TRIES:
            assert await d.async_round() > 200  # waits: no hammering
            assert len(ai.tasks) == n
    assert "quota exceeded" in d.last_error
    d._not_before = 0.0
    assert await d.async_round() == describe.IDLE  # this event is left alone
    assert len(ai.tasks) == describe.TRIES


async def test_ai_not_there_yet(hass, entry, media, ai):
    await setup(hass, entry)
    await on_since(entry, 300)
    await arrive(hass, entry, media, name(entry, 60, "cour_person.mp4"))
    hass.states.async_set(AI, "unavailable")
    assert await entry.runtime_data.describer.async_round() == 60.0
    assert ai.tasks == []


async def test_off_by_default_and_turning_off_resets(hass, entry, media):
    await setup(hass, entry)
    rt = entry.runtime_data
    assert rt.describer is None
    assert await rt.store.call("meta", "describe_since") is None


async def test_options(hass, entry, media, ai):
    await setup(hass, entry)
    hass.states.async_set("ai_task.text_only", "unknown", {"supported_features": int(F.GENERATE_DATA)})

    async def submit(**kw):
        r = await hass.config_entries.options.async_init(entry.entry_id)
        base = {
            k.schema: k.default()
            for k in r["data_schema"].schema
            if callable(getattr(k, "default", None))
        }
        return await hass.config_entries.options.async_configure(r["flow_id"], {**base, **kw})

    r = await submit(**{OPT_AI_ENTITY: "ai_task.text_only"})
    assert r["errors"] == {OPT_AI_ENTITY: "ai_no_pictures"}
    r = await submit(**{OPT_AI_ENTITY: AI, OPT_ALARMS: ["alarm_control_panel.maison"]})
    assert r["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert entry.runtime_data.describer and entry.runtime_data.alarm
    r = await submit()  # both pickers cleared
    assert r["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert entry.runtime_data.describer is None and entry.runtime_data.alarm is None


def test_clean_and_pick():
    assert clean("« Un chat noir. »") == "Un chat noir."
    assert clean(None) == ""
    assert len(clean("a" * 500)) == describe.MAX_CHARS
    assert pick([1, 2], 3) == [1, 2]
    assert pick(list(range(9)), 3) == [0, 4, 8]
