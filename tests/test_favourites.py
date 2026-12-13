"""Favourites, saved views and entities with annotations, kept in the
store so they follow the user across browsers."""

from __future__ import annotations

import pytest

from custom_components.annotations.model import InvalidAnnotation
from custom_components.annotations.store import AnnotationStore

MIN = 60_000


@pytest.fixture
def store(tmp_path):
    return AnnotationStore(str(tmp_path / "a.db"))


class DescribeFavourites:
    def it_starts_empty(self, store):
        assert store.favourites() == []

    def it_stars_and_unstars_in_order(self, store):
        store.set_favourite("sensor.gas", True)
        store.set_favourite("sensor.water", True)
        assert store.favourites() == ["sensor.gas", "sensor.water"]
        store.set_favourite("sensor.gas", True)  # again: moves to the end
        assert store.favourites() == ["sensor.water", "sensor.gas"]
        assert store.set_favourite("sensor.water", False) == ["sensor.gas"]

    def it_replaces_the_list_without_repeats(self, store):
        assert store.set_favourites(["Sensor.A", "sensor.b", "sensor.a"]) == [
            "sensor.a",
            "sensor.b",
        ]

    def it_refuses_what_is_not_an_entity_id(self, store):
        with pytest.raises(InvalidAnnotation):
            store.set_favourite("not an id", True)
        with pytest.raises(InvalidAnnotation):
            store.set_favourites(["sensor.ok", "nope"])
        assert store.favourites() == []

    def it_survives_a_new_store_on_the_same_file(self, tmp_path):
        AnnotationStore(str(tmp_path / "a.db")).set_favourite("sensor.gas", True)
        assert AnnotationStore(str(tmp_path / "a.db")).favourites() == ["sensor.gas"]


class DescribeViews:
    def it_says_none_were_ever_saved(self, store):
        assert store.views() is None

    def it_keeps_views_by_name_once_any_case(self, store):
        saved = store.set_views(
            [
                {"name": " Utilities ", "rows": ["sensor.gas", "sensor.gas"]},
                {"name": "basement", "rows": ["sensor.temp", "bad id"]},
                {"name": "UTILITIES", "rows": ["sensor.water"]},
                {"name": "", "rows": []},
            ]
        )
        assert saved == [
            {"name": "basement", "rows": ["sensor.temp"]},
            {"name": "UTILITIES", "rows": ["sensor.water"]},
        ]
        assert store.views() == saved

    def it_remembers_an_empty_list_as_saved(self, store):
        store.set_views([])
        assert store.views() == []


class DescribeEntityActivity:
    def it_lists_entities_with_annotations_latest_first(self, store):
        store.create(
            {"label": "a", "start_ms": 0, "end_ms": MIN, "entity_ids": ["sensor.gas"]}
        )
        later = store.create(
            {
                "label": "b",
                "start_ms": 0,
                "end_ms": MIN,
                "entity_ids": ["sensor.water", "sensor.gas"],
            }
        )
        store.create({"label": "general", "start_ms": 0, "entity_ids": []})
        store.update(later["id"], {"note": "touched"})
        rows = store.entity_activity()
        assert [r["entity_id"] for r in rows][:2] in (
            ["sensor.gas", "sensor.water"],
            ["sensor.water", "sensor.gas"],
        )
        by_id = {r["entity_id"]: r for r in rows}
        assert by_id["sensor.gas"]["count"] == 2
        assert by_id["sensor.water"]["count"] == 1
        assert by_id["sensor.gas"]["updated_ms"] >= by_id["sensor.water"]["updated_ms"]
        assert set(by_id) == {"sensor.gas", "sensor.water"}
