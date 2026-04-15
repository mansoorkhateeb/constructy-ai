# Updated for final realistic MVP - Caveat fixes applied
"""
DPP (Digital Product Passport) service with blockchain anchoring.
"""

from __future__ import annotations

import json
import os
from datetime import datetime
from pathlib import Path
from uuid import uuid4
from typing import Dict, List, Optional
from urllib.parse import urlparse

from models.waste import DPPRegisterRequest, DPPRecord
from services.ethereum_dpp import anchor_dpp_ethereum, link_listing_ethereum, ethereum_runtime_status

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
    for row in rows:
        if row.get("batch_id") == payload.batch_id:
            existing = DPPRecord(**row)
            if existing.verification_status.startswith("pending"):
                runtime = ethereum_runtime_status()
                if runtime.get("config_ready"):
                    chain = anchor_dpp_ethereum(
                        {
                            "dpp_id": existing.dpp_id,
                            "batch_id": existing.batch_id,
                            "listing_id": existing.listing_id,
                            "material_category": existing.material_category,
                            "quantity_tons": existing.quantity_tons,
                            "location": existing.location,
                            "owner": existing.owner,
                            "blockchain_hash": existing.blockchain_hash,
                        }
                    )
                    existing.verification_status = "anchored" if bool(chain.get("verified")) else str(chain.get("status") or "pending")
                    existing.network = chain.get("network") or existing.network
                    existing.contract_address = chain.get("contract_address") or existing.contract_address
                    existing.chain_id = chain.get("chain_id") or existing.chain_id
                    existing.chain_tx_hash = chain.get("tx_hash") or existing.chain_tx_hash
                    existing.chain_block_hash = chain.get("block_hash") or existing.chain_block_hash
                    existing.chain_block_number = chain.get("block_number") or existing.chain_block_number
                    existing.chain_storage_ref = chain.get("storage_ref") or existing.chain_storage_ref
                    existing.chain_verified = bool(chain.get("verified"))
                    existing.chain_error = chain.get("error")
                    rows = [existing.model_dump() if r.get("dpp_id") == existing.dpp_id else r for r in rows]
                    _save(rows)
            return existing
    # If legacy data contains duplicate batch rows, prefer latest record for idempotency.
    for row in reversed(rows):
        if row.get("batch_id") == payload.batch_id:
            return DPPRecord(**row)
    dpp_id = f"DPP-{uuid4().hex[:10].upper()}"
    chain = anchor_dpp_ethereum(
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
    verification_status = "anchored" if bool(chain.get("verified")) else str(chain.get("status") or "pending")
    rec = DPPRecord(
        dpp_id=dpp_id,
        batch_id=payload.batch_id,
        listing_id=payload.listing_id,
        material_category=payload.material_category,
        quantity_tons=payload.quantity_tons,
        location=payload.location,
        owner=payload.owner,
        blockchain_hash=payload.blockchain_hash,
        network=chain.get("network"),
        contract_address=chain.get("contract_address"),
        chain_id=chain.get("chain_id"),
        chain_tx_hash=chain.get("tx_hash"),
        chain_block_hash=chain.get("block_hash"),
        chain_block_number=chain.get("block_number"),
        chain_storage_ref=chain.get("storage_ref"),
        chain_verified=bool(chain.get("verified")),
        verification_status=verification_status,
        chain_error=chain.get("error"),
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
        return {
            "dpp_id": dpp_id,
            "found": False,
            "chain_valid": False,
            "verified": False,
            "verification_status": "failed",
        }
    runtime = ethereum_runtime_status()
    missing = runtime.get("missing_fields", [])
    config_ready = bool(runtime.get("config_ready"))
    status = rec.verification_status
    if status == "pending_config" and config_ready:
        status = "pending_error"
    verified = bool(rec.chain_verified and status == "anchored")
    explorer_base = os.getenv("ETH_EXPLORER_BASE_URL", "https://sepolia.etherscan.io/tx/")
    explorer_url = f"{explorer_base}{rec.chain_tx_hash}" if rec.chain_tx_hash else None
    return {
        "dpp_id": dpp_id,
        "found": True,
        "chain_valid": bool(rec.chain_verified),
        "tx_hash": rec.chain_tx_hash,
        "block_hash": rec.chain_block_hash,
        "block_index": None,
        "timestamp": rec.created_at,
        "storage_ref": rec.chain_storage_ref,
        "verification_status": status,
        "network": rec.network,
        "contract_address": rec.contract_address,
        "chain_id": rec.chain_id,
        "batch_id": rec.batch_id,
        "listing_id": rec.listing_id,
        "block_number": rec.chain_block_number,
        "explorer_url": explorer_url,
        "config_ready": config_ready,
        "missing_fields": missing,
        "error": rec.chain_error
        or ("Ethereum configuration incomplete" if status == "pending_config" else None),
        "verified": verified,
    }


def _extract_dpp_id_from_qr(qr_data: str) -> Optional[str]:
    raw = (qr_data or "").strip()
    if not raw:
        return None

    if raw.upper().startswith("DPP-"):
        return raw

    try:
        parsed = json.loads(raw)
        if isinstance(parsed, dict):
            dpp_id = parsed.get("dpp_id")
            if isinstance(dpp_id, str) and dpp_id.strip():
                return dpp_id.strip()
            verify_url = parsed.get("verify_url")
            if isinstance(verify_url, str):
                maybe = _extract_dpp_id_from_verify_url(verify_url)
                if maybe:
                    return maybe
    except json.JSONDecodeError:
        pass

    return _extract_dpp_id_from_verify_url(raw)


def _extract_dpp_id_from_verify_url(value: str) -> Optional[str]:
    try:
        path = urlparse(value.strip()).path or ""
    except Exception:
        return None
    parts = [p for p in path.split("/") if p]
    if len(parts) >= 2 and parts[-2].lower() == "verify":
        candidate = parts[-1].strip()
        return candidate if candidate.upper().startswith("DPP-") else None
    return None


def verify_dpp_qr_payload(qr_data: str) -> Dict:
    dpp_id = _extract_dpp_id_from_qr(qr_data)
    if not dpp_id:
        return {
            "dpp_id": "",
            "found": False,
            "chain_valid": False,
            "verified": False,
            "verification_status": "failed",
            "error": "Invalid QR payload: could not extract dpp_id",
        }
    return verify_dpp_record(dpp_id)


def link_dpp_listing(dpp_id: str, listing_id: str) -> Optional[DPPRecord]:
    rows = _load()
    for idx, row in enumerate(rows):
        if row.get("dpp_id") != dpp_id:
            continue
        if row.get("listing_id") == listing_id and row.get("listing_linked_at"):
            return DPPRecord(**row)
        chain = link_listing_ethereum(dpp_id=dpp_id, listing_id=listing_id)
        row["listing_id"] = listing_id
        row["listing_linked_at"] = _now_iso()
        row["listing_link_tx_hash"] = chain.get("tx_hash")
        row["chain_error"] = chain.get("error")
        if chain.get("verified"):
            row["verification_status"] = "anchored"
            row["chain_verified"] = True
            row["chain_tx_hash"] = chain.get("tx_hash") or row.get("chain_tx_hash")
            row["chain_block_hash"] = chain.get("block_hash") or row.get("chain_block_hash")
            row["chain_block_number"] = chain.get("block_number") or row.get("chain_block_number")
        rows[idx] = row
        _save(rows)
        return DPPRecord(**row)
    return None

