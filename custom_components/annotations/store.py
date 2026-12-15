"""SQLite store for annotations.

Synchronous on purpose: Home Assistant calls it through the executor. One
connection per call keeps it safe across executor threads.
"""

from __future__ import annotations

import json
import re
import sqlite3
import time
import uuid
from contextlib import closing
from typing import Any

from .const import MAX_LABEL
from .detect import answers, covered
from .edges import already_known
from .model import InvalidAnnotation, clean_text, label_key, validate

_SCHEMA = """
CREATE TABLE IF NOT EXISTS annotations (
    id TEXT PRIMARY KEY,
    start_ms INTEGER NOT NULL,
    end_ms INTEGER,
    label TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '[]',
    color TEXT,
    source_id TEXT UNIQUE,
    amount REAL,
    created_ms INTEGER NOT NULL,
    updated_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS annotations_start ON annotations (start_ms);
CREATE TABLE IF NOT EXISTS annotation_entities (
    annotation_id TEXT NOT NULL REFERENCES annotations (id) ON DELETE CASCADE,
    entity_id TEXT NOT NULL,
    PRIMARY KEY (annotation_id, entity_id)
);
CREATE INDEX IF NOT EXISTS annotation_entities_entity
    ON annotation_entities (entity_id);
CREATE TABLE IF NOT EXISTS watched (
    entity_id TEXT PRIMARY KEY,
    enabled INTEGER NOT NULL DEFAULT 1,
    min_steps REAL,
    last_prompt_ms INTEGER,
    min_power REAL
);
CREATE TABLE IF NOT EXISTS pending (
    id TEXT PRIMARY KEY,
    entity_id TEXT NOT NULL,
    start_ms INTEGER NOT NULL,
    end_ms INTEGER NOT NULL,
    kind TEXT NOT NULL,
    amount REAL,
    status TEXT NOT NULL DEFAULT 'open',
    created_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS pending_entity ON pending (entity_id, start_ms);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS annotation_parts (
    annotation_id TEXT NOT NULL REFERENCES annotations (id) ON DELETE CASCADE,
    entity_id TEXT NOT NULL,
    amount REAL,
    start_ms INTEGER,
    end_ms INTEGER,
    PRIMARY KEY (annotation_id, entity_id)
);
CREATE TABLE IF NOT EXISTS datapoints_map (
    annotation_id TEXT PRIMARY KEY,
    datapoints_id TEXT NOT NULL UNIQUE,
    annotation_hash TEXT NOT NULL,
    datapoints_hash TEXT NOT NULL,
    note TEXT NOT NULL,
    synced_ms INTEGER NOT NULL
);
"""


def _now_ms() -> int:
    return int(time.time() * 1000)


class AnnotationStore:
    """User-created annotations on entities."""

    def __init__(self, path: str) -> None:
        self._path = path
        with closing(self._connect()) as conn, conn:
            conn.executescript(_SCHEMA)
            watched = {r[1] for r in conn.execute("PRAGMA table_info(watched)")}
            if "min_power" not in watched:
                conn.execute("ALTER TABLE watched ADD COLUMN min_power REAL")
            columns = {r[1] for r in conn.execute("PRAGMA table_info(pending)")}
            if "parts" not in columns:
                conn.execute("ALTER TABLE pending ADD COLUMN parts TEXT")
            # Added in 0.3.2; existing annotations keep learning (0).
            columns = {r[1] for r in conn.execute("PRAGMA table_info(annotations)")}
            if "one_off" not in columns:
                conn.execute(
                    "ALTER TABLE annotations ADD COLUMN one_off INTEGER NOT NULL DEFAULT 0"
                )

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._path)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON")
        return conn

    @staticmethod
    def _rows(conn: sqlite3.Connection, rows: list[sqlite3.Row]) -> list[dict]:
        ids = [row["id"] for row in rows]
        entities: dict[str, list[str]] = {i: [] for i in ids}
        if ids:
            marks = ",".join("?" * len(ids))
            for link in conn.execute(
                "SELECT annotation_id, entity_id FROM annotation_entities "
                f"WHERE annotation_id IN ({marks}) ORDER BY rowid",  # noqa: S608
                ids,
            ):
                entities[link["annotation_id"]].append(link["entity_id"])
        parts: dict[str, dict[str, dict]] = {i: {} for i in ids}
        if ids:
            for part in conn.execute(
                f"SELECT * FROM annotation_parts WHERE annotation_id IN ({marks})",  # noqa: S608
                ids,
            ):
                parts[part["annotation_id"]][part["entity_id"]] = {
                    "amount": part["amount"],
                    "start": part["start_ms"],
                    "end": part["end_ms"],
                }
        return [
            {
                "id": row["id"],
                "start": row["start_ms"],
                "end": row["end_ms"],
                "label": row["label"],
                "note": row["note"],
                "tags": json.loads(row["tags"]),
                "entity_ids": entities[row["id"]],
                "color": row["color"],
                "source_id": row["source_id"],
                "amount": row["amount"],
                "parts": parts[row["id"]],
                "one_off": bool(row["one_off"]),
                "created": row["created_ms"],
                "updated": row["updated_ms"],
            }
            for row in rows
        ]

    def _write(self, conn: sqlite3.Connection, annotation_id: str, clean: dict) -> None:
        conn.execute(
            "DELETE FROM annotation_entities WHERE annotation_id = ?", (annotation_id,)
        )
        conn.executemany(
            "INSERT INTO annotation_entities VALUES (?, ?)",
            [(annotation_id, entity_id) for entity_id in clean["entity_ids"]],
        )
        conn.execute(
            "DELETE FROM annotation_parts WHERE annotation_id = ?", (annotation_id,)
        )
        conn.executemany(
            "INSERT INTO annotation_parts VALUES (?, ?, ?, ?, ?)",
            [
                (annotation_id, e, p["amount"], p["start_ms"], p["end_ms"])
                for e, p in clean["parts"].items()
            ],
        )

    def create(self, data: dict[str, Any]) -> dict[str, Any]:
        clean = validate(data)
        annotation_id = uuid.uuid4().hex
        now = _now_ms()
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "INSERT INTO annotations (id, start_ms, end_ms, label, note, tags, "
                "color, source_id, amount, created_ms, updated_ms, one_off) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                (
                    annotation_id,
                    clean["start_ms"],
                    clean["end_ms"],
                    clean["label"],
                    clean["note"],
                    json.dumps(clean["tags"]),
                    clean["color"],
                    clean["source_id"],
                    clean["amount"],
                    now,
                    now,
                    int(clean["one_off"]),
                ),
            )
            self._write(conn, annotation_id, clean)
            conn.executemany(
                "INSERT OR IGNORE INTO watched (entity_id) VALUES (?)",
                [(entity_id,) for entity_id in clean["entity_ids"]],
            )
        created = self.get(annotation_id)
        assert created is not None
        return created

    def has_source(self, source_id: str) -> bool:
        with closing(self._connect()) as conn:
            row = conn.execute(
                "SELECT 1 FROM annotations WHERE source_id = ?", (source_id,)
            ).fetchone()
        return row is not None

    def import_many(self, items: list[dict[str, Any]]) -> dict[str, int]:
        """Create each item unless its source_id was imported before.
        Invalid items are counted and skipped."""
        counts = {"imported": 0, "skipped": 0, "invalid": 0}
        for item in items:
            source_id = item.get("source_id")
            if source_id and self.has_source(str(source_id)):
                counts["skipped"] += 1
                continue
            try:
                self.create(item)
            except ValueError:
                counts["invalid"] += 1
                continue
            counts["imported"] += 1
        return counts

    def update(self, annotation_id: str, changes: dict[str, Any]) -> dict[str, Any]:
        current = self.get(annotation_id)
        if current is None:
            raise KeyError(annotation_id)
        clean = validate(
            changes,
            {
                "start_ms": current["start"],
                "end_ms": current["end"],
                "label": current["label"],
                "note": current["note"],
                "tags": current["tags"],
                "entity_ids": current["entity_ids"],
                "color": current["color"],
                "amount": current["amount"],
                "one_off": current.get("one_off", False),
                "parts": {
                    e: {
                        "amount": p["amount"],
                        "start_ms": p["start"],
                        "end_ms": p["end"],
                    }
                    for e, p in current["parts"].items()
                },
            },
        )
        # A new span or new entities: the old measurements no longer hold.
        moved = (
            clean["start_ms"] != current["start"]
            or clean["end_ms"] != current["end"]
            or set(clean["entity_ids"]) != set(current["entity_ids"])
        )
        if moved and "parts" not in changes:
            clean["parts"] = {}
            if (
                "amount" not in changes
                or clean["entity_ids"][:1] != current["entity_ids"][:1]
            ):
                clean["amount"] = None
            elif clean["amount"] is not None and clean["entity_ids"]:
                clean["parts"][clean["entity_ids"][0]] = {
                    "amount": clean["amount"],
                    "start_ms": None,
                    "end_ms": None,
                }
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "UPDATE annotations SET start_ms = ?, end_ms = ?, label = ?, note = ?, "
                "tags = ?, color = ?, amount = ?, one_off = ?, updated_ms = ? "
                "WHERE id = ?",
                (
                    clean["start_ms"],
                    clean["end_ms"],
                    clean["label"],
                    clean["note"],
                    json.dumps(clean["tags"]),
                    clean["color"],
                    clean["amount"],
                    int(clean["one_off"]),
                    _now_ms(),
                    annotation_id,
                ),
            )
            self._write(conn, annotation_id, clean)
        updated = self.get(annotation_id)
        assert updated is not None
        return updated

    def delete(self, annotation_id: str) -> bool:
        with closing(self._connect()) as conn, conn:
            cursor = conn.execute(
                "DELETE FROM annotations WHERE id = ?", (annotation_id,)
            )
        return cursor.rowcount > 0

    def get(self, annotation_id: str) -> dict[str, Any] | None:
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM annotations WHERE id = ?", (annotation_id,)
            ).fetchall()
            found = self._rows(conn, rows)
        return found[0] if found else None

    def list(
        self,
        start_ms: int | None = None,
        end_ms: int | None = None,
        entity_ids: list[str] | None = None,
        label: str | None = None,
        tag: str | None = None,
        limit: int = 200,
        include_general: bool = False,
        general: bool = False,
    ) -> list[dict[str, Any]]:
        """Newest first; filters combine. Spans overlapping [start, end] match,
        and points inside it. With `include_general`, an entity filter also
        lets through general annotations (those on no entity); `general`
        keeps only those."""
        clauses: list[str] = []
        params: list[Any] = []
        if start_ms is not None:
            clauses.append("COALESCE(end_ms, start_ms) >= ?")
            params.append(start_ms)
        if end_ms is not None:
            clauses.append("start_ms <= ?")
            params.append(end_ms)
        no_entities = (
            "NOT EXISTS (SELECT 1 FROM annotation_entities e "
            "WHERE e.annotation_id = annotations.id)"
        )
        if general:
            clauses.append(no_entities)
        elif entity_ids:
            marks = ",".join("?" * len(entity_ids))
            on_them = (
                "EXISTS (SELECT 1 FROM annotation_entities e WHERE "
                f"e.annotation_id = annotations.id AND e.entity_id IN ({marks}))"
            )
            clauses.append(
                f"({on_them} OR {no_entities})" if include_general else on_them
            )
            params.extend(entity_ids)
        if label:
            clauses.append("lower(label) = lower(?)")
            params.append(" ".join(label.split()))
        if tag:
            clauses.append(
                "EXISTS (SELECT 1 FROM json_each(annotations.tags) "
                "WHERE lower(json_each.value) = lower(?))"
            )
            params.append(" ".join(tag.split()))
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        params.append(limit)
        with closing(self._connect()) as conn:
            rows = conn.execute(
                f"SELECT * FROM annotations {where} "  # noqa: S608
                "ORDER BY start_ms DESC LIMIT ?",
                params,
            ).fetchall()
            return self._rows(conn, rows)

    def labels(self, limit: int = 30) -> list[str]:
        """Distinct labels, most recently used first, case-insensitive and
        each as first written. One-offs ("don't learn from it") are left
        out: they are never offered as suggestions."""
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT label, created_ms, updated_ms FROM annotations "
                "WHERE one_off = 0"
            ).fetchall()
        return _distinct_labels(rows, limit)

    def label_uses(self, limit: int = 200) -> list[dict[str, Any]]:
        """Each label (no one-offs) with how often and when it was last
        used, and on which entities: for the editor's few label chips,
        ranked by use and kept to the meters being annotated."""
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT a.id, a.label, a.created_ms, a.updated_ms, a.start_ms, "
                "e.entity_id FROM annotations a "
                "LEFT JOIN annotation_entities e ON e.annotation_id = a.id "
                "WHERE a.one_off = 0"
            ).fetchall()
        uses: dict[str, dict[str, Any]] = {}
        seen: dict[str, set[str]] = {}
        for row in rows:
            key = label_key(row["label"])
            use = uses.setdefault(
                key,
                {"label": row["label"], "count": 0, "last_ms": 0, "entity_ids": []},
            )
            ids = seen.setdefault(key, set())
            if row["id"] not in ids:
                ids.add(row["id"])
                use["count"] += 1
                use["last_ms"] = max(use["last_ms"], row["start_ms"])
            if row["entity_id"] and row["entity_id"] not in use["entity_ids"]:
                use["entity_ids"].append(row["entity_id"])
        out = sorted(uses.values(), key=lambda u: (-u["count"], -u["last_ms"]))
        return out[:limit]

    def spelling(self, label: str, exclude_id: str | None = None) -> str | None:
        """How a label was first written, if it is in use in any case: a
        new "shower" is saved as the "Shower" you wrote first."""
        key = label_key(label)
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT id, label FROM annotations ORDER BY created_ms, rowid"
            ).fetchall()
        for row in rows:
            if row["id"] != exclude_id and label_key(row["label"]) == key:
                return row["label"]
        return None

    def tags(self, limit: int = 50) -> list[str]:
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT json_each.value AS tag, MAX(updated_ms) AS used "
                "FROM annotations, json_each(annotations.tags) "
                "GROUP BY lower(json_each.value) ORDER BY used DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [row["tag"] for row in rows]

    def all(self) -> list[dict[str, Any]]:
        """Every annotation, oldest first."""
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM annotations ORDER BY start_ms"
            ).fetchall()
            return self._rows(conn, rows)

    def by_source(self, source_id: str) -> dict[str, Any] | None:
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM annotations WHERE source_id = ?", (source_id,)
            ).fetchall()
            found = self._rows(conn, rows)
        return found[0] if found else None

    # ── Data Points mapping ───────────────────────────────────────────────

    def dp_links(self) -> list[dict[str, Any]]:
        """annotation id ↔ Data Points id, with each side's hash when last
        synced and the Data Points note as it was then."""
        with closing(self._connect()) as conn:
            rows = conn.execute("SELECT * FROM datapoints_map").fetchall()
        return [
            {
                "annotation_id": row["annotation_id"],
                "datapoints_id": row["datapoints_id"],
                "annotation_hash": row["annotation_hash"],
                "datapoints_hash": row["datapoints_hash"],
                "note": json.loads(row["note"]),
                "synced": row["synced_ms"],
            }
            for row in rows
        ]

    def dp_link(
        self,
        annotation_id: str,
        datapoints_id: str,
        annotation_hash: str,
        datapoints_hash: str,
        note: dict[str, Any],
        now_ms: int | None = None,
    ) -> None:
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "DELETE FROM datapoints_map WHERE annotation_id = ? "
                "OR datapoints_id = ?",
                (annotation_id, datapoints_id),
            )
            conn.execute(
                "INSERT INTO datapoints_map VALUES (?, ?, ?, ?, ?, ?)",
                (
                    annotation_id,
                    datapoints_id,
                    annotation_hash,
                    datapoints_hash,
                    json.dumps(note, default=str),
                    now_ms if now_ms is not None else _now_ms(),
                ),
            )

    def dp_unlink(self, annotation_id: str) -> None:
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "DELETE FROM datapoints_map WHERE annotation_id = ?", (annotation_id,)
            )

    # ── watched entities ──────────────────────────────────────────────────

    def watched(self) -> list[dict[str, Any]]:
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT entity_id, enabled, min_steps, min_power, last_prompt_ms "
                "FROM watched "
                "ORDER BY entity_id"
            ).fetchall()
        return [
            {
                "entity_id": row["entity_id"],
                "enabled": bool(row["enabled"]),
                "min_steps": row["min_steps"],
                "min_power": row["min_power"],
                "last_prompt": row["last_prompt_ms"],
            }
            for row in rows
        ]

    def set_watched(
        self,
        entity_id: str,
        enabled: bool | None = None,
        min_steps: float | None = None,
        clear_min_steps: bool = False,
        min_power: float | None = None,
        clear_min_power: bool = False,
    ) -> None:
        """Turn prompts for an entity on or off, or set its own minimum size."""
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "INSERT OR IGNORE INTO watched (entity_id) VALUES (?)", (entity_id,)
            )
            if enabled is not None:
                conn.execute(
                    "UPDATE watched SET enabled = ? WHERE entity_id = ?",
                    (int(enabled), entity_id),
                )
            if min_steps is not None or clear_min_steps:
                conn.execute(
                    "UPDATE watched SET min_steps = ? WHERE entity_id = ?",
                    (min_steps, entity_id),
                )
            if min_power is not None or clear_min_power:
                conn.execute(
                    "UPDATE watched SET min_power = ? WHERE entity_id = ?",
                    (min_power, entity_id),
                )

    def mark_prompted(self, entity_id: str, when_ms: int) -> None:
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "UPDATE watched SET last_prompt_ms = ? WHERE entity_id = ?",
                (when_ms, entity_id),
            )

    def labels_for(self, entity_id: str, limit: int = 3) -> list[str]:
        """This entity's labels, most recently used first (no one-offs)."""
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT a.label, a.created_ms, a.updated_ms FROM annotations a "
                "JOIN annotation_entities e ON e.annotation_id = a.id "
                "WHERE e.entity_id = ? AND a.one_off = 0",
                (entity_id,),
            ).fetchall()
        return _distinct_labels(rows, limit)

    # ── "what was that?" prompts ──────────────────────────────────────────

    @staticmethod
    def _pending(row: sqlite3.Row) -> dict[str, Any]:
        item = {
            "id": row["id"],
            "entity_id": row["entity_id"],
            "start": row["start_ms"],
            "end": row["end_ms"],
            "kind": row["kind"],
            "amount": row["amount"],
            "status": row["status"],
            "created": row["created_ms"],
            "parts": json.loads(row["parts"]) if row["parts"] else [],
        }
        item["entity_ids"] = [p["entity_id"] for p in item["parts"]] or [
            row["entity_id"]
        ]
        return item

    @staticmethod
    def _parts_of(change: dict[str, Any], entity_id: str) -> list[dict[str, Any]]:
        """A change as its per-entity parts; a single change is one part."""
        if change.get("parts"):
            return change["parts"]
        return [{**change, "entity_id": entity_id}]

    def add_pending(
        self,
        entity_id: str,
        candidates: list[dict[str, Any]],
        now_ms: int,
        rivals: dict[str, list[dict[str, Any]]] | None = None,
    ) -> list[dict[str, Any]]:
        """Store new changes. A change (or a change together, with `parts`
        on several entities) is skipped when one of its parts was already
        asked about (open, answered or dismissed) or annotated. With
        `rivals`, every change found on each entity, an annotation covers
        only the change it fits best: labeling the dryer leaves the kettle
        on top of it to ask about, and a dishwasher run the toilet flush
        during it."""
        added: list[dict[str, Any]] = []
        with closing(self._connect()) as conn, conn:
            for change in candidates:
                start, end = change["start_ms"], change["end_ms"]
                parts = self._parts_of(change, entity_id)
                rows = conn.execute(
                    "SELECT entity_id, start_ms, end_ms, parts FROM pending "
                    "WHERE start_ms <= ? AND end_ms >= ?",
                    (end, start),
                ).fetchall()
                asked: dict[str, list[tuple]] = {}
                for row in rows:
                    for part in (
                        json.loads(row["parts"])
                        if row["parts"]
                        else [
                            {
                                "entity_id": row["entity_id"],
                                "start_ms": row["start_ms"],
                                "end_ms": row["end_ms"],
                            }
                        ]
                    ):
                        asked.setdefault(part["entity_id"], []).append(
                            (part["start_ms"], part["end_ms"])
                        )
                known = False
                for part in parts:
                    spans = list(asked.get(part["entity_id"], []))
                    annotated = [
                        (r[0], r[1])
                        for r in conn.execute(
                            "SELECT a.start_ms, a.end_ms FROM annotations a JOIN "
                            "annotation_entities e ON e.annotation_id = a.id WHERE "
                            "e.entity_id = ? AND a.start_ms <= ? AND "
                            "COALESCE(a.end_ms, a.start_ms) >= ?",
                            (part["entity_id"], part["end_ms"], part["start_ms"]),
                        ).fetchall()
                    ]
                    if rivals is None:
                        spans += annotated
                    elif covered(
                        part, annotated + spans, rivals.get(part["entity_id"], [])
                    ):
                        # A prompt, like an annotation, covers only the
                        # change it fits best: asking about the kettle on
                        # top of the dryer doesn't answer the dryer.
                        known = True
                        break
                    else:
                        continue
                    if already_known(part, spans):
                        known = True
                        break
                if known:
                    continue
                primary = parts[0]["entity_id"]
                item = {
                    "id": uuid.uuid4().hex,
                    "entity_id": primary,
                    "start": start,
                    "end": end,
                    "kind": change["kind"],
                    "amount": change.get("amount", change.get("change")),
                    "status": "open",
                    "created": now_ms,
                    "parts": change.get("parts") or [],
                }
                item["entity_ids"] = [p["entity_id"] for p in parts]
                conn.execute(
                    "INSERT INTO pending (id, entity_id, start_ms, end_ms, kind, "
                    "amount, status, created_ms, parts) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (
                        item["id"],
                        primary,
                        start,
                        end,
                        item["kind"],
                        item["amount"],
                        "open",
                        now_ms,
                        json.dumps(item["parts"]) if item["parts"] else None,
                    ),
                )
                added.append(item)
        return added

    def close_answered(
        self, entity_ids: list[str], start: float, end: float | None
    ) -> list[str]:
        """Close the open prompts an annotation saved some other way (the
        editor, voice, a dashboard button) says what they were. Returns
        their ids."""
        closed: list[str] = []
        wanted = set(entity_ids)
        with closing(self._connect()) as conn, conn:
            rows = conn.execute("SELECT * FROM pending WHERE status = 'open'")
            for row in rows.fetchall():
                item = self._pending(row)
                parts = item["parts"] or [
                    {
                        "entity_id": item["entity_id"],
                        "start_ms": item["start"],
                        "end_ms": item["end"],
                        "kind": item["kind"],
                    }
                ]
                if any(
                    p["entity_id"] in wanted
                    and answers({"kind": item["kind"], **p}, start, end)
                    for p in parts
                ):
                    conn.execute(
                        "UPDATE pending SET status = 'annotated' WHERE id = ?",
                        (item["id"],),
                    )
                    closed.append(item["id"])
        return closed

    def open_pending(self, limit: int = 50) -> list[dict[str, Any]]:
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM pending WHERE status = 'open' "
                "ORDER BY end_ms DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [self._pending(row) for row in rows]

    def get_pending(self, pending_id: str) -> dict[str, Any] | None:
        with closing(self._connect()) as conn:
            row = conn.execute(
                "SELECT * FROM pending WHERE id = ?", (pending_id,)
            ).fetchone()
        return self._pending(row) if row else None

    def close_pending(self, pending_id: str, status: str) -> bool:
        """Mark answered or dismissed. Closed items stay, so the same change
        is not asked about again, until they expire."""
        with closing(self._connect()) as conn, conn:
            cursor = conn.execute(
                "UPDATE pending SET status = ? WHERE id = ? AND status = 'open'",
                (status, pending_id),
            )
        return cursor.rowcount > 0

    def reopen_pending(self, pending_ids: list[str]) -> list[str]:
        """Undo answers: back to open (answered or closed by an annotation
        that was then deleted). Dismissed ones stay dismissed. Returns the
        ids reopened."""
        reopened = []
        with closing(self._connect()) as conn, conn:
            for pending_id in pending_ids:
                cursor = conn.execute(
                    "UPDATE pending SET status = 'open' WHERE id = ? AND "
                    "status IN ('answered', 'annotated')",
                    (pending_id,),
                )
                if cursor.rowcount:
                    reopened.append(pending_id)
        return reopened

    def expire_pending(self, before_ms: int) -> int:
        with closing(self._connect()) as conn, conn:
            cursor = conn.execute("DELETE FROM pending WHERE end_ms < ?", (before_ms,))
        return cursor.rowcount

    def get_meta(self, key: str) -> str | None:
        with closing(self._connect()) as conn:
            row = conn.execute(
                "SELECT value FROM meta WHERE key = ?", (key,)
            ).fetchone()
        return row["value"] if row else None

    def set_meta(self, key: str, value: str) -> None:
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "INSERT INTO meta (key, value) VALUES (?, ?) "
                "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                (key, value),
            )

    # ── entities: activity, favourites and saved views ────────────────────

    def entity_activity(self) -> list[dict[str, Any]]:
        """Every entity with an annotation: how many, and when one of them
        was last made or changed. Latest first."""
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT e.entity_id AS entity_id, COUNT(*) AS count, "
                "MAX(a.updated_ms) AS updated_ms FROM annotation_entities e "
                "JOIN annotations a ON a.id = e.annotation_id "
                "GROUP BY e.entity_id ORDER BY updated_ms DESC, e.entity_id"
            ).fetchall()
        return [
            {
                "entity_id": r["entity_id"],
                "count": r["count"],
                "updated_ms": r["updated_ms"],
            }
            for r in rows
        ]

    def favourites(self) -> list[str]:
        """Entities starred to find them quickly, in the order starred."""
        raw = self.get_meta("favourites")
        try:
            value = json.loads(raw) if raw else []
        except ValueError:
            return []
        return (
            [i for i in value if isinstance(i, str)] if isinstance(value, list) else []
        )

    def set_favourite(self, entity_id: str, favourite: bool) -> list[str]:
        """Star or unstar one entity; returns them all."""
        entity_id = entity_id.strip().lower()
        if not _ENTITY_ID.match(entity_id):
            raise InvalidAnnotation(f"Not an entity id: {entity_id}")
        now = [i for i in self.favourites() if i != entity_id]
        if favourite:
            now.append(entity_id)
        self.set_meta("favourites", json.dumps(now[:MAX_FAVOURITES]))
        return self.favourites()

    def set_favourites(self, entity_ids: list[str]) -> list[str]:
        """Replace the favourites (in this order)."""
        clean: list[str] = []
        for raw in entity_ids:
            entity_id = str(raw).strip().lower()
            if not _ENTITY_ID.match(entity_id):
                raise InvalidAnnotation(f"Not an entity id: {entity_id}")
            if entity_id not in clean:
                clean.append(entity_id)
        self.set_meta("favourites", json.dumps(clean[:MAX_FAVOURITES]))
        return self.favourites()

    def views(self) -> list[dict[str, Any]] | None:
        """Saved views (named sets of charts), or None if never saved here,
        so the panel knows to bring in the ones a browser kept."""
        raw = self.get_meta("views")
        if raw is None:
            return None
        try:
            value = json.loads(raw)
        except ValueError:
            return []
        return _clean_views(value) if isinstance(value, list) else []

    def set_views(self, views: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """Replace the saved views; a name is kept once, whatever its case."""
        clean = _clean_views(views)
        self.set_meta("views", json.dumps(clean))
        return clean

    # ── library of known changes ──────────────────────────────────────────

    def rename_label(
        self, old: str, new: str, entity_id: str | None = None
    ) -> list[str]:
        """Rename (or merge into an existing label) every annotation labeled
        `old`, case-insensitively, optionally only those on `entity_id`.
        Returns the ids changed. A forgotten mark moves with the label."""
        new = clean_text(new)[:MAX_LABEL]
        if not new:
            raise InvalidAnnotation("A label is required.")
        old_key = " ".join(old.split()).lower()
        params: list[Any] = [old_key]
        where = "lower(label) = ?"
        if entity_id:
            where += (
                " AND EXISTS (SELECT 1 FROM annotation_entities e WHERE "
                "e.annotation_id = annotations.id AND e.entity_id = ?)"
            )
            params.append(entity_id)
        with closing(self._connect()) as conn, conn:
            ids = [
                row["id"]
                for row in conn.execute(
                    f"SELECT id FROM annotations WHERE {where}",  # noqa: S608
                    params,
                ).fetchall()
            ]
            conn.executemany(
                "UPDATE annotations SET label = ?, updated_ms = ? WHERE id = ?",
                [(new, _now_ms(), i) for i in ids],
            )
        forgotten = self.forgotten()
        moved = {
            k.rsplit("|", 1)[0] + "|" + new.lower()
            if k.rsplit("|", 1)[1] == old_key
            and (entity_id is None or k.rsplit("|", 1)[0] == entity_id)
            else k
            for k in forgotten
        }
        if moved != forgotten:
            self._set_forgotten(moved)
        meters = self.price_meters()
        if entity_id is None and old_key in meters and label_key(new) not in meters:
            # The label's "priced from" goes with it.
            meters[label_key(new)] = meters.pop(old_key)
            self.set_meta("price_meters", json.dumps(meters, sort_keys=True))
        return ids

    def prompt_modes(self) -> dict[str, str]:
        """`entity_id|label` → "ask" or "suggest": whether a change that looks
        like this known change prompts, or is only suggested."""
        raw = self.get_meta("prompt_modes")
        return dict(json.loads(raw)) if raw else {}

    def set_prompt_mode(self, entity_id: str, label: str, mode: str | None) -> None:
        """Set "ask" or "suggest"; None goes back to the default."""
        key = f"{entity_id}|{' '.join(label.split()).lower()}"
        modes = self.prompt_modes()
        if mode is None:
            modes.pop(key, None)
        else:
            modes[key] = mode
        self.set_meta("prompt_modes", json.dumps(modes, sort_keys=True))

    def price_meters(self) -> dict[str, str]:
        """Each label's chosen meter ("priced from"), by label key. A label
        not in it (every label before 0.6.0) is automatic: priced from the
        most specific meter on each annotation."""
        raw = self.get_meta("price_meters")
        try:
            value = json.loads(raw) if raw else {}
        except ValueError:
            return {}
        if not isinstance(value, dict):
            return {}
        return {
            k: v
            for k, v in value.items()
            if isinstance(k, str) and isinstance(v, str) and _ENTITY_ID.match(v)
        }

    def set_price_meter(self, label: str, entity_id: str | None) -> dict[str, str]:
        """Price a label from one meter; None goes back to automatic."""
        key = label_key(label)
        if not key:
            raise InvalidAnnotation("A label is required.")
        meters = self.price_meters()
        if entity_id is None:
            meters.pop(key, None)
        else:
            entity_id = entity_id.strip().lower()
            if not _ENTITY_ID.match(entity_id):
                raise InvalidAnnotation(f"Not an entity id: {entity_id}")
            meters[key] = entity_id
        self.set_meta("price_meters", json.dumps(meters, sort_keys=True))
        return meters

    def forgotten(self) -> set[str]:
        """`entity_id|label` pairs never to suggest."""
        raw = self.get_meta("forgotten")
        return set(json.loads(raw)) if raw else set()

    def _set_forgotten(self, keys: set[str]) -> None:
        self.set_meta("forgotten", json.dumps(sorted(keys)))

    def rejected_guesses(self) -> list[str]:
        """ "No" said to a guess for a change: `entity_id|start_ms|label`
        items, oldest first. Never offered again for that change."""
        raw = self.get_meta("rejected_guesses")
        return list(json.loads(raw)) if raw else []

    def reject_guess(self, entity_ids: list[str], start_ms: float, label: str) -> None:
        """Remember "No" to `label` for the change at `start_ms`."""
        from .guesses import MAX_REJECTED, reject_key

        items = self.rejected_guesses()
        for entity_id in entity_ids:
            key = reject_key(entity_id, start_ms, label)
            if key not in items:
                items.append(key)
        self.set_meta("rejected_guesses", json.dumps(items[-MAX_REJECTED:]))

    def set_forgotten(self, entity_id: str, label: str, forgotten: bool) -> None:
        key = f"{entity_id}|{' '.join(label.split()).lower()}"
        keys = self.forgotten()
        keys = keys | {key} if forgotten else keys - {key}
        self._set_forgotten(keys)


_ENTITY_ID = re.compile(r"^[a-z_]+\.[a-z0-9_]+$")
MAX_FAVOURITES = 200
MAX_VIEWS = 100


def _clean_views(value: list[Any]) -> list[dict[str, Any]]:
    """Views as {name, rows}: names trimmed and unique (any case), rows
    entity ids, sorted by name."""
    out: dict[str, dict[str, Any]] = {}
    for view in value:
        if not isinstance(view, dict):
            continue
        name = clean_text(str(view.get("name") or ""))[:MAX_LABEL]
        rows = view.get("rows")
        if not name or not isinstance(rows, list):
            continue
        ids = [r for r in rows if isinstance(r, str) and _ENTITY_ID.match(r)]
        out[name.lower()] = {"name": name, "rows": list(dict.fromkeys(ids))}
    return sorted(out.values(), key=lambda v: v["name"].lower())[:MAX_VIEWS]


def _distinct_labels(rows: list[sqlite3.Row], limit: int) -> list[str]:
    """Labels from (label, created_ms, updated_ms) rows: one per label
    whatever its case, as first written, most recently used first."""
    first: dict[str, tuple[int, str]] = {}
    used: dict[str, int] = {}
    for row in rows:
        key = label_key(row["label"])
        if key not in first or row["created_ms"] < first[key][0]:
            first[key] = (row["created_ms"], row["label"])
        used[key] = max(used.get(key, 0), row["updated_ms"])
    order = sorted(used, key=lambda k: -used[k])
    return [first[k][1] for k in order[:limit]]
