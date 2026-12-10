"""SQLite store for annotations.

Synchronous on purpose: Home Assistant calls it through the executor. One
connection per call keeps it safe across executor threads.
"""

from __future__ import annotations

import json
import sqlite3
import time
import uuid
from contextlib import closing
from typing import Any

from .const import MAX_LABEL
from .edges import already_known
from .model import InvalidAnnotation, clean_text, validate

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
    last_prompt_ms INTEGER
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
"""


def _now_ms() -> int:
    return int(time.time() * 1000)


class AnnotationStore:
    """User-created annotations on entities."""

    def __init__(self, path: str) -> None:
        self._path = path
        with closing(self._connect()) as conn, conn:
            conn.executescript(_SCHEMA)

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
                f"WHERE annotation_id IN ({marks}) ORDER BY entity_id",  # noqa: S608
                ids,
            ):
                entities[link["annotation_id"]].append(link["entity_id"])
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

    def create(self, data: dict[str, Any]) -> dict[str, Any]:
        clean = validate(data)
        annotation_id = uuid.uuid4().hex
        now = _now_ms()
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "INSERT INTO annotations VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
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
            },
        )
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "UPDATE annotations SET start_ms = ?, end_ms = ?, label = ?, note = ?, "
                "tags = ?, color = ?, amount = ?, updated_ms = ? WHERE id = ?",
                (
                    clean["start_ms"],
                    clean["end_ms"],
                    clean["label"],
                    clean["note"],
                    json.dumps(clean["tags"]),
                    clean["color"],
                    clean["amount"],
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
    ) -> list[dict[str, Any]]:
        """Newest first; filters combine. Spans overlapping [start, end] match,
        and points inside it."""
        clauses: list[str] = []
        params: list[Any] = []
        if start_ms is not None:
            clauses.append("COALESCE(end_ms, start_ms) >= ?")
            params.append(start_ms)
        if end_ms is not None:
            clauses.append("start_ms <= ?")
            params.append(end_ms)
        if entity_ids:
            marks = ",".join("?" * len(entity_ids))
            clauses.append(
                "EXISTS (SELECT 1 FROM annotation_entities e WHERE "
                f"e.annotation_id = annotations.id AND e.entity_id IN ({marks}))"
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
        """Distinct labels, most recently used first (case-insensitive)."""
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT label, MAX(updated_ms) AS used FROM annotations "
                "GROUP BY lower(label) ORDER BY used DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [row["label"] for row in rows]

    def tags(self, limit: int = 50) -> list[str]:
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT json_each.value AS tag, MAX(updated_ms) AS used "
                "FROM annotations, json_each(annotations.tags) "
                "GROUP BY lower(json_each.value) ORDER BY used DESC LIMIT ?",
                (limit,),
            ).fetchall()
        return [row["tag"] for row in rows]

    # ── watched entities ──────────────────────────────────────────────────

    def watched(self) -> list[dict[str, Any]]:
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT entity_id, enabled, min_steps, last_prompt_ms FROM watched "
                "ORDER BY entity_id"
            ).fetchall()
        return [
            {
                "entity_id": row["entity_id"],
                "enabled": bool(row["enabled"]),
                "min_steps": row["min_steps"],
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

    def mark_prompted(self, entity_id: str, when_ms: int) -> None:
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "UPDATE watched SET last_prompt_ms = ? WHERE entity_id = ?",
                (when_ms, entity_id),
            )

    def labels_for(self, entity_id: str, limit: int = 3) -> list[str]:
        """This entity's labels, most recently used first."""
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT a.label, MAX(a.updated_ms) AS used FROM annotations a "
                "JOIN annotation_entities e ON e.annotation_id = a.id "
                "WHERE e.entity_id = ? GROUP BY lower(a.label) "
                "ORDER BY used DESC LIMIT ?",
                (entity_id, limit),
            ).fetchall()
        return [row["label"] for row in rows]

    # ── "what was that?" prompts ──────────────────────────────────────────

    @staticmethod
    def _pending(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "entity_id": row["entity_id"],
            "start": row["start_ms"],
            "end": row["end_ms"],
            "kind": row["kind"],
            "amount": row["amount"],
            "status": row["status"],
            "created": row["created_ms"],
        }

    def add_pending(
        self, entity_id: str, candidates: list[dict[str, Any]], now_ms: int
    ) -> list[dict[str, Any]]:
        """Store new changes; one overlapping a known one (open, answered or
        dismissed) or an annotation on the entity is skipped."""
        added: list[dict[str, Any]] = []
        with closing(self._connect()) as conn, conn:
            for change in candidates:
                start, end = change["start_ms"], change["end_ms"]
                rows = conn.execute(
                    "SELECT start_ms, end_ms FROM pending WHERE entity_id = ? "
                    "AND start_ms <= ? AND end_ms >= ? UNION ALL "
                    "SELECT a.start_ms, a.end_ms FROM annotations a JOIN "
                    "annotation_entities e ON e.annotation_id = a.id WHERE "
                    "e.entity_id = ? AND a.start_ms <= ? AND "
                    "COALESCE(a.end_ms, a.start_ms) >= ?",
                    (entity_id, end, start, entity_id, end, start),
                ).fetchall()
                if already_known(change, [(r[0], r[1]) for r in rows]):
                    continue
                item = {
                    "id": uuid.uuid4().hex,
                    "entity_id": entity_id,
                    "start": start,
                    "end": end,
                    "kind": change["kind"],
                    "amount": change.get("amount", change.get("change")),
                    "status": "open",
                    "created": now_ms,
                }
                conn.execute(
                    "INSERT INTO pending VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    (
                        item["id"],
                        entity_id,
                        start,
                        end,
                        item["kind"],
                        item["amount"],
                        "open",
                        now_ms,
                    ),
                )
                added.append(item)
        return added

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

    # ── library of known changes ──────────────────────────────────────────

    def rename_label(
        self, old: str, new: str, entity_id: str | None = None
    ) -> list[str]:
        """Rename (or merge into an existing label) every annotation labelled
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
        return ids

    def forgotten(self) -> set[str]:
        """`entity_id|label` pairs never to suggest."""
        raw = self.get_meta("forgotten")
        return set(json.loads(raw)) if raw else set()

    def _set_forgotten(self, keys: set[str]) -> None:
        self.set_meta("forgotten", json.dumps(sorted(keys)))

    def set_forgotten(self, entity_id: str, label: str, forgotten: bool) -> None:
        key = f"{entity_id}|{' '.join(label.split()).lower()}"
        keys = self.forgotten()
        keys = keys | {key} if forgotten else keys - {key}
        self._set_forgotten(keys)

    def missing_amounts(self, limit: int = 200) -> list[dict[str, Any]]:
        """Spans with entities but no measured amount, newest first."""
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT * FROM annotations WHERE amount IS NULL AND end_ms IS NOT NULL "
                "AND EXISTS (SELECT 1 FROM annotation_entities e "
                "WHERE e.annotation_id = annotations.id) "
                "ORDER BY start_ms DESC LIMIT ?",
                (limit,),
            ).fetchall()
            return self._rows(conn, rows)

    def set_amount(self, annotation_id: str, amount: float) -> None:
        """Record a measured amount without counting it as an edit."""
        with closing(self._connect()) as conn, conn:
            conn.execute(
                "UPDATE annotations SET amount = ? WHERE id = ?",
                (amount, annotation_id),
            )
