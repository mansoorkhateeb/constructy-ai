"""
Minimal blockchain-like ledger service for waste transaction transparency.
"""
from __future__ import annotations

import json
import hashlib
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional

from models.waste import WasteInput, MaterialFingerprint, Recommendation, RouteResult, BlockchainProof


CHAIN_FILE = Path(__file__).parent.parent / "data" / "waste_chain.json"


def _canonical_json(data: Dict) -> str:
    return json.dumps(data, sort_keys=True, separators=(",", ":"))


def _sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _to_chain_payload(
    waste_input: WasteInput,
    fingerprint: MaterialFingerprint,
    recommendation: Recommendation,
    route: RouteResult,
    estimated_value: float,
    co2_saved: str,
) -> Dict:
    return {
        "waste_input": {
            "type": waste_input.type.value,
            "quantity": waste_input.quantity,
            "condition": waste_input.condition.value,
            "location": waste_input.location,
        },
        "fingerprint": fingerprint.model_dump(),
        "recommendation": recommendation.model_dump(),
        "route": route.model_dump(),
        "impact": {"estimated_value": estimated_value, "co2_saved": co2_saved},
    }


def _genesis_block() -> Dict:
    payload = {
        "event": "genesis",
        "note": "Construction waste transparency ledger initialized",
    }
    timestamp = _now_iso()
    previous_hash = "0" * 64
    tx_hash = _sha256(_canonical_json(payload))
    header = _canonical_json(
        {
            "index": 0,
            "previous_hash": previous_hash,
            "tx_hash": tx_hash,
            "timestamp": timestamp,
        }
    )
    block_hash = _sha256(header)
    return {
        "index": 0,
        "timestamp": timestamp,
        "previous_hash": previous_hash,
        "tx_hash": tx_hash,
        "block_hash": block_hash,
        "storage_ref": f"cid-{tx_hash[:24]}",
        "payload": payload,
    }


def _load_chain() -> List[Dict]:
    CHAIN_FILE.parent.mkdir(parents=True, exist_ok=True)
    if not CHAIN_FILE.exists():
        chain = [_genesis_block()]
        _save_chain(chain)
        return chain
    with open(CHAIN_FILE, "r", encoding="utf-8") as f:
        chain = json.load(f)
    if not chain:
        chain = [_genesis_block()]
        _save_chain(chain)
    return chain


def _save_chain(chain: List[Dict]) -> None:
    with open(CHAIN_FILE, "w", encoding="utf-8") as f:
        json.dump(chain, f, indent=2)


def _build_block(index: int, previous_hash: str, payload: Dict) -> Dict:
    timestamp = _now_iso()
    tx_hash = _sha256(_canonical_json(payload))
    header = _canonical_json(
        {
            "index": index,
            "previous_hash": previous_hash,
            "tx_hash": tx_hash,
            "timestamp": timestamp,
        }
    )
    block_hash = _sha256(header)
    return {
        "index": index,
        "timestamp": timestamp,
        "previous_hash": previous_hash,
        "tx_hash": tx_hash,
        "block_hash": block_hash,
        "storage_ref": f"cid-{tx_hash[:24]}",
        "payload": payload,
    }


def verify_chain(chain: Optional[List[Dict]] = None) -> bool:
    chain = chain if chain is not None else _load_chain()
    if not chain:
        return False

    for i, block in enumerate(chain):
        payload = block.get("payload", {})
        expected_tx_hash = _sha256(_canonical_json(payload))
        if block.get("tx_hash") != expected_tx_hash:
            return False

        previous_hash = "0" * 64 if i == 0 else chain[i - 1].get("block_hash", "")
        if block.get("previous_hash") != previous_hash:
            return False

        expected_header = _canonical_json(
            {
                "index": block.get("index"),
                "previous_hash": block.get("previous_hash"),
                "tx_hash": block.get("tx_hash"),
                "timestamp": block.get("timestamp"),
            }
        )
        expected_block_hash = _sha256(expected_header)
        if block.get("block_hash") != expected_block_hash:
            return False

    return True


def record_waste_transaction(
    waste_input: WasteInput,
    fingerprint: MaterialFingerprint,
    recommendation: Recommendation,
    route: RouteResult,
    estimated_value: float,
    co2_saved: str,
) -> BlockchainProof:
    chain = _load_chain()
    payload = _to_chain_payload(
        waste_input=waste_input,
        fingerprint=fingerprint,
        recommendation=recommendation,
        route=route,
        estimated_value=estimated_value,
        co2_saved=co2_saved,
    )
    previous_hash = chain[-1]["block_hash"]
    index = len(chain)
    block = _build_block(index=index, previous_hash=previous_hash, payload=payload)
    chain.append(block)
    _save_chain(chain)
    chain_valid = verify_chain(chain)

    return BlockchainProof(
        tx_hash=block["tx_hash"],
        block_hash=block["block_hash"],
        previous_hash=block["previous_hash"],
        block_index=block["index"],
        timestamp=block["timestamp"],
        status="recorded" if chain_valid else "invalid",
        verification_passed=chain_valid,
        storage_ref=block.get("storage_ref"),
    )


def get_ledger() -> Dict:
    chain = _load_chain()
    return {
        "network": "WasteChain-Prototype",
        "blocks": chain,
        "is_valid": verify_chain(chain),
        "length": len(chain),
    }


def verify_transaction(tx_hash: str) -> Dict:
    chain = _load_chain()
    block = next((b for b in chain if b.get("tx_hash") == tx_hash), None)
    chain_valid = verify_chain(chain)
    if block is None:
        return {"found": False, "tx_hash": tx_hash, "chain_valid": chain_valid}
    return {
        "found": True,
        "tx_hash": tx_hash,
        "block_hash": block.get("block_hash"),
        "block_index": block.get("index"),
        "timestamp": block.get("timestamp"),
        "storage_ref": block.get("storage_ref"),
        "chain_valid": chain_valid,
        "verified": chain_valid,
    }
