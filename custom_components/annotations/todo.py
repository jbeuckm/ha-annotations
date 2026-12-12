"""A to-do list of open "What was that?" prompts, in Home Assistant's To-do
panel: rename an item to what it was to save it, check it off to dismiss."""

from __future__ import annotations

import asyncio

from homeassistant.components.todo import (
    TodoItem,
    TodoItemStatus,
    TodoListEntity,
    TodoListEntityFeature,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers.entity_platform import AddEntitiesCallback

from .const import DOMAIN, EVENT_CHANGED, KEY_PROMPTER
from .todo_items import decide, item_description, item_summary


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddEntitiesCallback
) -> None:
    async_add_entities([WhatWasThatList(entry)], update_before_add=True)


class WhatWasThatList(TodoListEntity):
    """Open prompts, newest first."""

    _attr_has_entity_name = True
    _attr_translation_key = "what_was_that"
    _attr_icon = "mdi:help-circle-outline"
    _attr_should_poll = False
    _attr_supported_features = (
        TodoListEntityFeature.UPDATE_TODO_ITEM
        | TodoListEntityFeature.DELETE_TODO_ITEM
        | TodoListEntityFeature.SET_DESCRIPTION_ON_ITEM
    )

    def __init__(self, entry: ConfigEntry) -> None:
        self._attr_unique_id = f"{entry.entry_id}_what_was_that"
        self._attr_todo_items: list[TodoItem] = []
        self._summaries: dict[str, str] = {}
        self._refresh_lock = asyncio.Lock()

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        self.async_on_remove(self.hass.bus.async_listen(EVENT_CHANGED, self._changed))

    @callback
    def _changed(self, _event: Event | None) -> None:
        # Answering fires a change for the new annotation, then one when the
        # prompt closes. Home Assistant drops an update requested while one is
        # running, which left answered prompts on the list; refresh in turn.
        self.hass.async_create_task(self._async_refresh())

    async def _async_refresh(self) -> None:
        async with self._refresh_lock:
            await self.async_update()
            self.async_write_ha_state()

    def _prompter(self):
        prompter = self.hass.data.get(DOMAIN, {}).get(KEY_PROMPTER)
        if prompter is None:
            raise HomeAssistantError("Annotations is not set up")
        return prompter

    async def async_update(self) -> None:
        prompter = self.hass.data.get(DOMAIN, {}).get(KEY_PROMPTER)
        if prompter is None:
            return
        items = await prompter.async_open_pending()
        todo: list[TodoItem] = []
        summaries: dict[str, str] = {}
        for item in items:
            summary = item_summary(
                prompter.describe(item, with_time=False), prompter.when(item)
            )
            summaries[item["id"]] = summary
            todo.append(
                TodoItem(
                    uid=item["id"],
                    summary=summary,
                    status=TodoItemStatus.NEEDS_ACTION,
                    description=item_description(await prompter.async_suggest(item)),
                )
            )
        self._summaries = summaries
        self._attr_todo_items = todo

    async def async_update_todo_item(self, item: TodoItem) -> None:
        original = self._summaries.get(item.uid or "")
        if original is None:
            raise HomeAssistantError("That prompt was already answered")
        action = decide(original, item.summary, item.status == TodoItemStatus.COMPLETED)
        if action is None:
            return
        if action[0] == "answer":
            await self._prompter().async_answer(item.uid, action[1])
        else:
            await self._prompter().async_dismiss(item.uid)

    async def async_delete_todo_items(self, uids: list[str]) -> None:
        for uid in uids:
            await self._prompter().async_dismiss(uid)
