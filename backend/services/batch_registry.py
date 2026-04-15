from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List, Optional


DATA_FILE = Path(__file__).parent.parent / "data" / "batch_records.json"


def _load() -> List[Dict]:
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    if not DATA_FILE.exists():
        return []
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return []


def _save(rows: List[Dict]) -> None:
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(rows, f, indent=2)


def upsert_batch_record(record: Dict) -> None:
    rows = _load()
    batch_id = str(record.get("batch_id", "")).strip()
    if not batch_id:
        return
    for i, row in enumerate(rows):
        if str(row.get("batch_id")) == batch_id:
            rows[i] = {**row, **record}
            _save(rows)
            return
    rows.append(record)
    _save(rows)


def get_batch_record(batch_id: str) -> Optional[Dict]:
    rows = _load()
    for row in rows:
        if str(row.get("batch_id")) == batch_id:
            return row
    return None

