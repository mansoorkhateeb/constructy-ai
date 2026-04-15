"""
DPP blockchain anchoring service.
"""
from __future__ import annotations

import json
import hashlib
from datetime import datetime, timezone
from typing import Dict

from services.blockchain import _load_chain, _save_chain, _build_block, verify_chain  # reuse existing chain internals


def _canonical_json(data: Dict) -> str:
    return json.dumps(data, sort_keys=True, separators=(",", ":"))


def _sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def anchor_dpp_payload(dpp_payload: Dict) -> Dict:
    chain = _load_chain()
    payload = {
        "event": "dpp_registered",
        "recorded_at": _now_iso(),
        "dpp": dpp_payload,
    }
    previous_hash = chain[-1]["block_hash"]
    index = len(chain)
    block = _build_block(index=index, previous_hash=previous_hash, payload=payload)
    chain.append(block)
    _save_chain(chain)
    valid = verify_chain(chain)
    return {
        "tx_hash": block["tx_hash"],
        "block_hash": block["block_hash"],
        "previous_hash": block["previous_hash"],
        "block_index": block["index"],
        "timestamp": block["timestamp"],
        "storage_ref": block.get("storage_ref"),
        "verified": valid,
        "status": "recorded" if valid else "invalid",
    }


def verify_dpp_anchor(tx_hash: str) -> Dict:
    chain = _load_chain()
    block = next((b for b in chain if b.get("tx_hash") == tx_hash), None)
    chain_valid = verify_chain(chain)
    if block is None:
        return {"found": False, "chain_valid": chain_valid, "verified": False}
    return {
        "found": True,
        "chain_valid": chain_valid,
        "tx_hash": tx_hash,
        "block_hash": block.get("block_hash"),
        "block_index": block.get("index"),
        "timestamp": block.get("timestamp"),
        "storage_ref": block.get("storage_ref"),
        "verified": chain_valid,
    }

