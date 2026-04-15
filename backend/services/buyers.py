"""
Buyer registry service for dashboard registration and decision suggestions.
"""
from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path
from typing import Dict, List

from models.waste import BuyerRegisterRequest, BuyerProfile

DATA_FILE = Path(__file__).parent.parent / "data" / "buyers.json"


def _now_iso() -> str:
    return datetime.utcnow().replace(microsecond=0).isoformat() + "Z"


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


def register_buyer(payload: BuyerRegisterRequest) -> BuyerProfile:
    rows = _load()
    for i, row in enumerate(rows):
        if str(row.get("phone")) == payload.phone:
            row["name"] = payload.name
            row["location"] = payload.location
            row["material_accepted"] = payload.material_accepted
            row["price_per_ton"] = payload.price_per_ton
            rows[i] = row
            _save(rows)
            return BuyerProfile(**row)
    next_id = max([int(x.get("id", 0)) for x in rows], default=0) + 1
    rec = BuyerProfile(
        id=next_id,
        name=payload.name,
        phone=payload.phone,
        location=payload.location,
        material_accepted=payload.material_accepted,
        price_per_ton=payload.price_per_ton,
        created_at=_now_iso(),
    )
    rows.append(rec.model_dump())
    _save(rows)
    return rec


def list_buyers(location: str | None = None) -> List[BuyerProfile]:
    rows = [BuyerProfile(**x) for x in _load()]
    if location:
        rows = [x for x in rows if location.lower() in x.location.lower()]
    rows.sort(key=lambda x: x.created_at, reverse=True)
    return rows
