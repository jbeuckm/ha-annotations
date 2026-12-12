"""Tests for the What was that? to-do list entity."""

from __future__ import annotations

import asyncio
import enum
import sys
from types import ModuleType, SimpleNamespace

todo = ModuleType("homeassistant.components.todo")


class TodoListEntity:
    pass


class TodoItemStatus(enum.StrEnum):
    NEEDS_ACTION = "needs_action"
    COMPLETED = "completed"


todo.TodoListEntity = TodoListEntity
todo.TodoItem = lambda **kw: SimpleNamespace(**kw)
todo.TodoItemStatus = TodoItemStatus
todo.TodoListEntityFeature = SimpleNamespace(
    UPDATE_TODO_ITEM=1, DELETE_TODO_ITEM=2, SET_DESCRIPTION_ON_ITEM=4
)
sys.modules.setdefault("homeassistant.components.todo", todo)
sys.modules.setdefault(
    "homeassistant.helpers.entity_platform", ModuleType("entity_platform")
)
sys.modules["homeassistant.helpers.entity_platform"].AddEntitiesCallback = object

from custom_components.annotations.const import DOMAIN, KEY_PROMPTER  # noqa: E402
from custom_components.annotations.todo import WhatWasThatList  # noqa: E402


def _item(pending_id):
    return {"id": pending_id, "entity_id": "sensor.gas", "kind": "usage"}


def it_drops_an_answered_prompt_even_while_refreshing():
    async def run():
        pending = [_item("answered"), _item("open")]
        slow = asyncio.Event()
        reads = 0

        async def executor(func, *args):
            nonlocal reads
            reads += 1
            result = list(func(*args))
            if reads == 1:
                await slow.wait()  # the first refresh is still running
            return result

        async def suggest(_item):
            return []

        prompter = SimpleNamespace(
            store=SimpleNamespace(open_pending=lambda: pending),
            describe=lambda item, **_kw: item["id"],
            when=lambda _item: "",
            async_suggest=suggest,
        )
        tasks = []
        hass = SimpleNamespace(
            data={DOMAIN: {KEY_PROMPTER: prompter}},
            async_add_executor_job=executor,
            async_create_task=lambda coro: tasks.append(asyncio.ensure_future(coro)),
        )
        prompter.async_open_pending = lambda: hass.async_add_executor_job(
            prompter.store.open_pending
        )
        entity = WhatWasThatList(SimpleNamespace(entry_id="e1"))
        entity.hass = hass
        entity.async_write_ha_state = lambda: None

        entity._changed(None)  # the annotation was created
        await asyncio.sleep(0)
        pending.remove(pending[0])  # then the prompt was closed
        entity._changed(None)
        slow.set()
        await asyncio.gather(*tasks)
        return [item.uid for item in entity._attr_todo_items]

    assert asyncio.run(run()) == ["open"]
