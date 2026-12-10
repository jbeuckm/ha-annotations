"""SQLite store for detected events.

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

from .const import STATUS_LABELLED, STATUS_NEW, STATUSES
from .events import normalize_label, spans_overlap

_SCHEMA = """
CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    start_ms INTEGER NOT NULL,
    end_ms INTEGER NOT NULL,
    meters TEXT NOT NULL,
    status TEXT NOT NULL,
    label TEXT,
    created_ms INTEGER NOT NULL,
    updated_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS events_start ON events (start_ms);
CREATE INDEX IF NOT EXISTS events_status ON events (status, start_ms);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
"""


def _now_ms() -> int:
    return int(time.time() * 1000)


def _row(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "start": row["start_ms"],
        "end": row["end_ms"],
        "meters": json.loads(row["meters"]),
        "status": row["status"],
        "label": row["label"],
        "created": row["created_ms"],
        "updated": row["updated_ms"],
    }


class EventStore:
    """Detected usage events and their labelling state."""

    def __init__(self, path: str) -> None:
        self._path = path
        with closing(self._connect()) as conn, conn:
            conn.executescript(_SCHEMA)

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self._path)
        conn.row_factory = sqlite3.Row
        return conn

    # ── meta ──────────────────────────────────────────────────────────────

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

    # ── events ────────────────────────────────────────────────────────────

    def upsert(
        self, groups: list[dict[str, Any]], slack_ms: float, now_ms: int | None = None
    ) -> list[dict[str, Any]]:
        """Add grouped bumps; return only the events that are new.

        A group that overlaps an existing event on a shared meter is the same
        event seen again (scans overlap). An unlabelled one is widened to cover
        both; a labelled or ignored one is left alone, so it never comes back.
        """
        now_ms = now_ms or _now_ms()
        created: list[dict[str, Any]] = []
        with closing(self._connect()) as conn, conn:
            for group in groups:
                rows = conn.execute(
                    "SELECT * FROM events WHERE start_ms <= ? AND end_ms >= ?",
                    (group["end"] + slack_ms, group["start"] - slack_ms),
                ).fetchall()
                match = next(
                    (
                        _row(row)
                        for row in rows
                        if set(json.loads(row["meters"])) & set(group["meters"])
                        and spans_overlap(
                            row["start_ms"],
                            row["end_ms"],
                            group["start"],
                            group["end"],
                            slack_ms,
                        )
                    ),
                    None,
                )
                if match is None:
                    event = {
                        "id": uuid.uuid4().hex,
                        "start": int(group["start"]),
                        "end": int(group["end"]),
                        "meters": group["meters"],
                        "status": STATUS_NEW,
                        "label": None,
                        "created": now_ms,
                        "updated": now_ms,
                    }
                    conn.execute(
                        "INSERT INTO events VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                        (
                            event["id"],
                            event["start"],
                            event["end"],
                            json.dumps(event["meters"]),
                            event["status"],
                            None,
                            now_ms,
                            now_ms,
                        ),
                    )
                    created.append(event)
                    continue
                if match["status"] != STATUS_NEW:
                    continue
                meters = dict(match["meters"])
                for entity_id, seen in group["meters"].items():
                    old = meters.get(entity_id)
                    if old is None:
                        meters[entity_id] = seen
                        continue
                    meters[entity_id] = {
                        "amount": max(old["amount"], seen["amount"]),
                        "start": min(old["start"], seen["start"]),
                        "end": max(old["end"], seen["end"]),
                    }
                conn.execute(
                    "UPDATE events SET start_ms = ?, end_ms = ?, meters = ?, "
                    "updated_ms = ? WHERE id = ?",
                    (
                        int(min(match["start"], group["start"])),
                        int(max(match["end"], group["end"])),
                        json.dumps(meters),
                        now_ms,
                        match["id"],
                    ),
                )
        return created

    def get(self, event_id: str) -> dict[str, Any] | None:
        with closing(self._connect()) as conn:
            row = conn.execute(
                "SELECT * FROM events WHERE id = ?", (event_id,)
            ).fetchone()
        return _row(row) if row else None

    def list(
        self,
        status: str | None = STATUS_NEW,
        limit: int = 50,
        start_ms: int | None = None,
        end_ms: int | None = None,
    ) -> list[dict[str, Any]]:
        """Events newest first, optionally by status and overlapping a range."""
        clauses: list[str] = []
        params: list[Any] = []
        if status is not None:
            if status not in STATUSES:
                raise ValueError(f"unknown status: {status}")
            clauses.append("status = ?")
            params.append(status)
        if start_ms is not None:
            clauses.append("end_ms >= ?")
            params.append(start_ms)
        if end_ms is not None:
            clauses.append("start_ms <= ?")
            params.append(end_ms)
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        params.append(limit)
        with closing(self._connect()) as conn:
            rows = conn.execute(
                f"SELECT * FROM events {where} ORDER BY start_ms DESC LIMIT ?",  # noqa: S608
                params,
            ).fetchall()
        return [_row(row) for row in rows]

    def count(self, status: str = STATUS_NEW) -> int:
        with closing(self._connect()) as conn:
            row = conn.execute(
                "SELECT COUNT(*) AS n FROM events WHERE status = ?", (status,)
            ).fetchone()
        return int(row["n"])

    def set_status(
        self, event_id: str, status: str, label: str | None = None
    ) -> dict[str, Any]:
        """Mark an event labelled (with its label) or ignored."""
        if status not in STATUSES:
            raise ValueError(f"unknown status: {status}")
        if status == STATUS_LABELLED:
            label = normalize_label(label or "")
            if not label:
                raise ValueError("a label is required")
        else:
            label = None
        with closing(self._connect()) as conn, conn:
            cursor = conn.execute(
                "UPDATE events SET status = ?, label = ?, updated_ms = ? WHERE id = ?",
                (status, label, _now_ms(), event_id),
            )
            if cursor.rowcount == 0:
                raise KeyError(event_id)
        event = self.get(event_id)
        assert event is not None
        return event

    def delete(self, event_ids: list[str]) -> int:
        """Remove unlabelled events; labelled and ignored ones are kept."""
        if not event_ids:
            return 0
        marks = ",".join("?" * len(event_ids))
        with closing(self._connect()) as conn, conn:
            cursor = conn.execute(
                f"DELETE FROM events WHERE status = ? AND id IN ({marks})",  # noqa: S608
                (STATUS_NEW, *event_ids),
            )
        return cursor.rowcount

    def recent_labels(self, limit: int = 20) -> list[str]:
        """Distinct labels, most recently used first (case-insensitive)."""
        with closing(self._connect()) as conn:
            rows = conn.execute(
                "SELECT label, MAX(updated_ms) AS used FROM events "
                "WHERE status = ? AND label IS NOT NULL "
                "GROUP BY lower(label) ORDER BY used DESC LIMIT ?",
                (STATUS_LABELLED, limit),
            ).fetchall()
        return [row["label"] for row in rows]
