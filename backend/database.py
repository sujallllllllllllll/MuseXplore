"""
MuseXplore SQLite Persistence Layer
Provides thread-safe SQLite operations, automatic schema initialization,
seed migration from exhibits.json, and visitor analytics storage.
"""

from __future__ import annotations
import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional

from config import settings


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection(db_path: Path | None = None) -> sqlite3.Connection:
    path = db_path or settings.DATABASE_PATH
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(path), check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


@contextmanager
def db_session(db_path: Path | None = None) -> Iterator[sqlite3.Connection]:
    conn = get_connection(db_path)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db(db_path: Path | None = None, seed_path: Path | None = None) -> None:
    """Create tables if missing and seed from exhibits.json if exhibits table is empty."""
    with db_session(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS exhibits (
                id TEXT PRIMARY KEY,
                image TEXT,
                category TEXT,
                content_json TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS analytics_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_type TEXT NOT NULL,
                exhibit_id TEXT,
                lang TEXT,
                source TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_analytics_type ON analytics_events(event_type)"
        )
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_analytics_exhibit ON analytics_events(exhibit_id)"
        )

        count = conn.execute("SELECT COUNT(*) FROM exhibits").fetchone()[0]
        if count == 0:
            _seed_from_json(conn, seed_path or settings.EXHIBITS_SEED_PATH)


def _seed_from_json(conn: sqlite3.Connection, seed_path: Path) -> None:
    if not seed_path.exists():
        return
    with open(seed_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    now = _utc_now()
    for ex in data.get("exhibits", []):
        conn.execute(
            """
            INSERT OR IGNORE INTO exhibits (id, image, category, content_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                str(ex["id"]),
                ex.get("image"),
                ex.get("category"),
                json.dumps(ex["content"], ensure_ascii=False),
                now,
                now,
            ),
        )


def _row_to_exhibit(row: sqlite3.Row) -> Dict[str, Any]:
    out: Dict[str, Any] = {
        "id": row["id"],
        "image": row["image"],
        "content": json.loads(row["content_json"]),
    }
    if row["category"]:
        out["category"] = row["category"]
    return out


def list_exhibits(db_path: Path | None = None) -> List[Dict[str, Any]]:
    with db_session(db_path) as conn:
        rows = conn.execute(
            "SELECT id, image, category, content_json FROM exhibits ORDER BY CAST(id AS INTEGER), id"
        ).fetchall()
    result = []
    for row in rows:
        content = json.loads(row["content_json"])
        en_title = content.get("en", {}).get("title", f"Exhibit {row['id']}")
        result.append(
            {
                "id": row["id"],
                "title": en_title,
                "image": row["image"],
                "category": row["category"],
            }
        )
    return result


def get_exhibit(exhibit_id: str, db_path: Path | None = None) -> Optional[Dict[str, Any]]:
    with db_session(db_path) as conn:
        row = conn.execute(
            "SELECT id, image, category, content_json FROM exhibits WHERE id = ?",
            (exhibit_id,),
        ).fetchone()
    return _row_to_exhibit(row) if row else None


def create_exhibit(payload: Dict[str, Any], db_path: Path | None = None) -> Dict[str, Any]:
    now = _utc_now()
    with db_session(db_path) as conn:
        existing = conn.execute(
            "SELECT 1 FROM exhibits WHERE id = ?", (payload["id"],)
        ).fetchone()
        if existing:
            raise ValueError(f"Exhibit '{payload['id']}' already exists")
        conn.execute(
            """
            INSERT INTO exhibits (id, image, category, content_json, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                payload["id"],
                payload.get("image"),
                payload.get("category"),
                json.dumps(payload["content"], ensure_ascii=False),
                now,
                now,
            ),
        )
    return get_exhibit(payload["id"], db_path)  # type: ignore[return-value]


def update_exhibit(
    exhibit_id: str, updates: Dict[str, Any], db_path: Path | None = None
) -> Optional[Dict[str, Any]]:
    existing = get_exhibit(exhibit_id, db_path)
    if not existing:
        return None
    new_image = updates.get("image", existing.get("image")) if "image" in updates else existing.get("image")
    new_category = updates.get("category", existing.get("category")) if "category" in updates else existing.get("category")
    new_content = updates.get("content") or existing["content"]
    now = _utc_now()
    with db_session(db_path) as conn:
        conn.execute(
            """
            UPDATE exhibits
            SET image = ?, category = ?, content_json = ?, updated_at = ?
            WHERE id = ?
            """,
            (
                new_image,
                new_category,
                json.dumps(new_content, ensure_ascii=False),
                now,
                exhibit_id,
            ),
        )
    return get_exhibit(exhibit_id, db_path)


def delete_exhibit(exhibit_id: str, db_path: Path | None = None) -> bool:
    with db_session(db_path) as conn:
        cur = conn.execute("DELETE FROM exhibits WHERE id = ?", (exhibit_id,))
        return cur.rowcount > 0


def record_analytics_event(
    event_type: str,
    exhibit_id: Optional[str] = None,
    lang: Optional[str] = None,
    source: Optional[str] = None,
    db_path: Path | None = None,
) -> None:
    with db_session(db_path) as conn:
        conn.execute(
            """
            INSERT INTO analytics_events (event_type, exhibit_id, lang, source, created_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            (event_type, exhibit_id, lang, source, _utc_now()),
        )


def get_analytics_summary(db_path: Path | None = None) -> Dict[str, Any]:
    with db_session(db_path) as conn:
        total = conn.execute("SELECT COUNT(*) FROM analytics_events").fetchone()[0]
        by_type_rows = conn.execute(
            "SELECT event_type, COUNT(*) AS cnt FROM analytics_events GROUP BY event_type"
        ).fetchall()
        by_lang_rows = conn.execute(
            "SELECT lang, COUNT(*) AS cnt FROM analytics_events WHERE lang IS NOT NULL GROUP BY lang"
        ).fetchall()
        top_exhibit_rows = conn.execute(
            """
            SELECT exhibit_id, COUNT(*) AS cnt
            FROM analytics_events
            WHERE exhibit_id IS NOT NULL
            GROUP BY exhibit_id
            ORDER BY cnt DESC
            LIMIT 10
            """
        ).fetchall()
    return {
        "total_events": total,
        "events_by_type": {r["event_type"]: r["cnt"] for r in by_type_rows},
        "events_by_language": {r["lang"]: r["cnt"] for r in by_lang_rows},
        "top_exhibits": [
            {"exhibit_id": r["exhibit_id"], "count": r["cnt"]} for r in top_exhibit_rows
        ],
    }


def count_exhibits(db_path: Path | None = None) -> int:
    with db_session(db_path) as conn:
        return int(conn.execute("SELECT COUNT(*) FROM exhibits").fetchone()[0])
