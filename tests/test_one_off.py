"""One-off annotations ("One-off (don't learn from it)"): saved like any other,
kept out of the Library, its guesses and merges."""

from __future__ import annotations

import sqlite3
from datetime import UTC

from custom_components.annotations.library import build_library, suggest
from custom_components.annotations.store import AnnotationStore
from tests.test_library import GAS, SHOWERS, at, example

PLUMBER = {**example(99, "Plumber", at(9, 14), 120, 30), "one_off": True}


def it_stores_and_updates_a_one_off(tmp_path):
    store = AnnotationStore(str(tmp_path / "a.db"))
    saved = store.create(
        {
            "label": "Plumber fixed the water heater",
            "start_ms": 0,
            "end_ms": 7_200_000,
            "entity_ids": ["sensor.gas"],
            "one_off": True,
        }
    )
    assert saved["one_off"] is True
    assert store.update(saved["id"], {"note": "new valve"})["one_off"] is True
    assert store.update(saved["id"], {"one_off": False})["one_off"] is False


def it_adds_the_column_to_an_older_store_keeping_every_annotation(tmp_path):
    path = str(tmp_path / "old.db")
    store = AnnotationStore(path)
    kept = store.create({"label": "Shower", "start_ms": 0, "entity_ids": []})
    with sqlite3.connect(path) as conn:
        conn.execute("ALTER TABLE annotations DROP COLUMN one_off")
    reopened = AnnotationStore(path)
    found = reopened.get(kept["id"])
    assert found["label"] == "Shower" and found["one_off"] is False


def it_keeps_a_one_off_out_of_the_library():
    library = build_library([*SHOWERS, PLUMBER], {"sensor.gas": GAS}, UTC, set())
    labels = {k["label"] for k in library["known"]}
    assert "shower" in labels and "Plumber" not in labels


def it_never_guesses_a_one_off():
    plumbers = [
        {**example(90 + i, "Plumber", at(i + 1, 14), 120, 30), "one_off": True}
        for i in range(4)
    ]
    change = {"start": at(8, 14), "end": at(8, 16), "amount": 30}
    guesses = suggest(change, "sensor.gas", plumbers, GAS, UTC, set(), starters=False)
    assert all(g["label"] != "Plumber" for g in guesses)


def it_never_offers_a_one_off_label_as_a_suggestion(tmp_path):
    store = AnnotationStore(str(tmp_path / "a.db"))
    store.create({"label": "Shower", "start_ms": 0, "entity_ids": ["sensor.gas"]})
    store.create(
        {
            "label": "Plumber fixed the water heater",
            "start_ms": 1000,
            "entity_ids": ["sensor.gas"],
            "one_off": True,
        }
    )
    assert store.labels() == ["Shower"]
    assert store.labels_for("sensor.gas") == ["Shower"]


def it_counts_each_labels_uses_and_meters_for_the_editors_chips(tmp_path):
    store = AnnotationStore(str(tmp_path / "a.db"))
    for i in range(3):
        store.create(
            {
                "label": "Shower" if i else "shower",
                "start_ms": i * 1000,
                "entity_ids": ["sensor.gas", "sensor.water"],
            }
        )
    store.create({"label": "Sauna", "start_ms": 5000, "entity_ids": ["sensor.kwh"]})
    store.create(
        {
            "label": "Plumber",
            "start_ms": 9000,
            "entity_ids": ["sensor.gas"],
            "one_off": True,
        }
    )
    uses = store.label_uses()
    assert [u["label"] for u in uses] == ["shower", "Sauna"]
    assert uses[0]["count"] == 3 and uses[0]["last_ms"] == 2000
    assert sorted(uses[0]["entity_ids"]) == ["sensor.gas", "sensor.water"]
