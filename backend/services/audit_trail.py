from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional


DATA_FILE = Path(__file__).parent.parent / "data" / "audit_trail.json"


def _now_iso() -> str:
    return datetime.utcnow().replace(microsecond=0).isoformat() + "Z"


def _load() -> List[Dict[str, Any]]:
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    if not DATA_FILE.exists():
        return []
    with open(DATA_FILE, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return []


def _save(rows: List[Dict[str, Any]]) -> None:
    with open(DATA_FILE, "w", encoding="utf-8") as f:
        json.dump(rows, f, indent=2)


def add_audit_event(
    batch_id: str,
    action: str,
    *,
    actor: str = "system",
    details: Optional[Dict[str, Any]] = None,
    chain_tx_hash: Optional[str] = None,
) -> Dict[str, Any]:
    rows = _load()
    event = {
        "batch_id": batch_id,
        "action": action,
        "timestamp": _now_iso(),
        "actor": actor,
        "details": details or {},
        "chain_tx_hash": chain_tx_hash,
    }
    rows.append(event)
    _save(rows)
    return event


def get_audit_history(batch_id: str) -> List[Dict[str, Any]]:
    rows = _load()
    out = [row for row in rows if str(row.get("batch_id")) == batch_id]
    out.sort(key=lambda x: str(x.get("timestamp", "")))
    return out

