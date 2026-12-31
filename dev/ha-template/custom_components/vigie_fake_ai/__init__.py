"""Dev HA only: an AI Task entity that answers without any AI (e2e tests, screenshots)."""

import asyncio

from homeassistant.components import ai_task
from homeassistant.components.ai_task.const import DATA_COMPONENT
from homeassistant.helpers import config_validation as cv

CONFIG_SCHEMA = cv.empty_config_schema("vigie_fake_ai")


class FakeAI(ai_task.AITaskEntity):
    entity_id = "ai_task.vigie_fake_ai"
    _attr_name = "Fausse IA"
    _attr_supported_features = (
        ai_task.AITaskEntityFeature.GENERATE_DATA | ai_task.AITaskEntityFeature.SUPPORT_ATTACHMENTS
    )

    async def _async_generate_data(self, task, chat_log):
        sizes = await asyncio.to_thread(lambda: [a.path.stat().st_size for a in task.attachments])
        assert sizes and all(sizes)
        return ai_task.GenDataTaskResult(
            conversation_id="fake",
            data="Une personne en manteau rouge, un sac noir à la main, traverse la cour vers la porte.",
        )


async def async_setup(hass, config):
    await hass.data[DATA_COMPONENT].async_add_entities([FakeAI()])
    return True
