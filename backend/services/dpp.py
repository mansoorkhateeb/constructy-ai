# Updated for final realistic MVP - Caveat fixes applied
"""
DPP (Digital Product Passport) service with blockchain anchoring.
"""

from __future__ import annotations

import json
from datetime import datetime
from pathlib import Path
from uuid import uuid4
from typing import Dict, List, Optional

from models.waste import DPPRegisterRequest, DPPRecord
from services.dpp_chain import anchor_dpp_payload, verify_dpp_anchor

DATA_FILE = Path(__file__).parent.parent / "data" / "dpp_records.json"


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


def register_dpp(payload: DPPRegisterRequest) -> DPPRecord:
    rows = _load()
    dpp_id = f"DPP-{uuid4().hex[:10].upper()}"
    chain = anchor_dpp_payload(
        {
            "dpp_id": dpp_id,
            "batch_id": payload.batch_id,
            "listing_id": payload.listing_id,
            "material_category": payload.material_category,
            "quantity_tons": payload.quantity_tons,
            "location": payload.location,
            "owner": payload.owner,
            "blockchain_hash": payload.blockchain_hash,
        }
    )
    rec = DPPRecord(
        dpp_id=dpp_id,
        batch_id=payload.batch_id,
        listing_id=payload.listing_id,
        material_category=payload.material_category,
        quantity_tons=payload.quantity_tons,
        location=payload.location,
        owner=payload.owner,
        blockchain_hash=payload.blockchain_hash,
        chain_tx_hash=chain.get("tx_hash"),
        chain_block_hash=chain.get("block_hash"),
        chain_storage_ref=chain.get("storage_ref"),
        chain_verified=bool(chain.get("verified")),
        verification_status="chain-anchored" if chain.get("verified") else "chain-invalid",
        created_at=_now_iso(),
    )
    rows.append(rec.model_dump())
    _save(rows)
    return rec


def get_dpp_by_batch(batch_id: str) -> Optional[DPPRecord]:
    rows = _load()
    for row in rows:
        if row.get("batch_id") == batch_id:
            return DPPRecord(**row)
    return None


def get_dpp_by_id(dpp_id: str) -> Optional[DPPRecord]:
    rows = _load()
    for row in rows:
        if row.get("dpp_id") == dpp_id:
            return DPPRecord(**row)
    return None


def verify_dpp_record(dpp_id: str) -> Dict:
    rec = get_dpp_by_id(dpp_id)
    if rec is None:
        return {"dpp_id": dpp_id, "found": False, "chain_valid": False, "verified": False}
    if not rec.chain_tx_hash:
        return {"dpp_id": dpp_id, "found": True, "chain_valid": False, "verified": False}
    result = verify_dpp_anchor(rec.chain_tx_hash)
    result["dpp_id"] = dpp_id
    return result

