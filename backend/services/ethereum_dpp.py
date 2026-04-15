"""
Ethereum DPP adapter for Sepolia integration.
Falls back to deterministic local hashes when web3/env is unavailable.
"""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
from datetime import datetime, timezone
from typing import Dict, Optional

try:
    from web3 import Web3
except Exception:  # pragma: no cover
    Web3 = None

try:
    from dotenv import load_dotenv
except Exception:  # pragma: no cover
    load_dotenv = None

if load_dotenv is not None:
    backend_dir = Path(__file__).resolve().parent.parent
    load_dotenv(backend_dir / ".env")
    load_dotenv(backend_dir.parent / ".env")


DPP_REGISTRY_ABI = [
    {
        "inputs": [
            {"internalType": "string", "name": "dppId", "type": "string"},
            {"internalType": "bytes32", "name": "contentHash", "type": "bytes32"},
            {"internalType": "bytes32", "name": "metadataHash", "type": "bytes32"},
        ],
        "name": "registerDpp",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    }
]


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _sha256(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _canonical(data: Dict) -> str:
    return json.dumps(data, sort_keys=True, separators=(",", ":"))


def _network_config() -> Dict:
    chain_id_raw = os.getenv("ETH_CHAIN_ID", "11155111")
    chain_id = int(chain_id_raw) if str(chain_id_raw).isdigit() else 11155111
    return {
        "rpc_url": os.getenv("ETH_RPC_URL", ""),
        "private_key": os.getenv("ETH_PRIVATE_KEY", ""),
        "contract_address": os.getenv("DPP_CONTRACT_ADDRESS", ""),
        "chain_id": chain_id,
        "network": "sepolia" if chain_id == 11155111 else f"chain-{chain_id}",
        "explorer_base": os.getenv("ETH_EXPLORER_BASE_URL", "https://sepolia.etherscan.io/tx/"),
    }


def _missing_config(cfg: Dict) -> list[str]:
    missing = []
    if not cfg.get("rpc_url"):
        missing.append("ETH_RPC_URL")
    if not cfg.get("private_key"):
        missing.append("ETH_PRIVATE_KEY")
    if not cfg.get("contract_address"):
        missing.append("DPP_CONTRACT_ADDRESS")
    return missing


def ethereum_runtime_status() -> Dict:
    cfg = _network_config()
    missing = _missing_config(cfg)
    return {
        "network": cfg["network"],
        "contract_address": cfg["contract_address"] or None,
        "chain_id": cfg["chain_id"],
        "config_ready": len(missing) == 0 and Web3 is not None,
        "missing_fields": missing + (["web3_dependency"] if Web3 is None else []),
    }


def _tx_link(tx_hash: Optional[str], explorer_base: str) -> Optional[str]:
    if not tx_hash:
        return None
    return f"{explorer_base}{tx_hash}"


def anchor_dpp_ethereum(payload: Dict) -> Dict:
    cfg = _network_config()
    base = ethereum_runtime_status()
    missing = [x for x in base.get("missing_fields", []) if x != "web3_dependency"]

    if not base.get("config_ready"):
        # graceful fallback: keep pending so batch flow stays non-blocking
        return {
            **base,
            "status": "pending_config",
            "verified": False,
            "tx_hash": None,
            "block_hash": None,
            "block_number": None,
            "timestamp": _now_iso(),
            "storage_ref": None,
            "explorer_url": None,
            "error": "Ethereum configuration incomplete",
        }

    try:
        w3 = Web3(Web3.HTTPProvider(cfg["rpc_url"]))
        if not w3.is_connected():
            return {
                **base,
                "status": "pending_rpc",
                "verified": False,
                "tx_hash": None,
                "block_hash": None,
                "block_number": None,
                "timestamp": _now_iso(),
                "storage_ref": None,
                "explorer_url": None,
                "error": "Could not connect to RPC",
            }

        try:
            checksum_address = Web3.to_checksum_address(cfg["contract_address"])
        except Exception:
            return {
                **base,
                "status": "pending_error",
                "verified": False,
                "tx_hash": None,
                "block_hash": None,
                "block_number": None,
                "timestamp": _now_iso(),
                "storage_ref": None,
                "explorer_url": None,
                "error": "Invalid DPP_CONTRACT_ADDRESS format",
            }

        contract_code = w3.eth.get_code(checksum_address)
        if not contract_code or contract_code in (b"", b"\x00"):
            return {
                **base,
                "status": "pending_error",
                "verified": False,
                "tx_hash": None,
                "block_hash": None,
                "block_number": None,
                "timestamp": _now_iso(),
                "storage_ref": None,
                "explorer_url": None,
                "error": "No contract bytecode found at DPP_CONTRACT_ADDRESS on selected chain",
            }

        account = w3.eth.account.from_key(cfg["private_key"])
        nonce = w3.eth.get_transaction_count(account.address)
        content_hash_hex = "0x" + _sha256(_canonical(payload))
        metadata_hash_hex = "0x" + _sha256(_canonical({"network": cfg["network"], "chain_id": cfg["chain_id"]}))
        contract = w3.eth.contract(
            address=checksum_address,
            abi=DPP_REGISTRY_ABI,
        )
        dpp_id = str(payload.get("dpp_id") or f"DPP-{_sha256(_canonical(payload))[:10].upper()}")
        tx_data = contract.functions.registerDpp(dpp_id, content_hash_hex, metadata_hash_hex).build_transaction(
            {
                "chainId": cfg["chain_id"],
                "from": account.address,
                "nonce": nonce,
            }
        )
        gas_estimate = w3.eth.estimate_gas(
            {
                "from": account.address,
                "to": tx_data["to"],
                "data": tx_data["data"],
            }
        )
        tx = {
            "chainId": tx_data["chainId"],
            "nonce": tx_data["nonce"],
            "to": tx_data["to"],
            "value": 0,
            "data": tx_data["data"],
            "gas": int(gas_estimate * 1.2),
            "gasPrice": w3.eth.gas_price,
        }
        signed = w3.eth.account.sign_transaction(tx, cfg["private_key"])
        tx_hash_bytes = w3.eth.send_raw_transaction(signed.raw_transaction)
        tx_hash = w3.to_hex(tx_hash_bytes)
        receipt = w3.eth.wait_for_transaction_receipt(tx_hash, timeout=60)
        verified = bool(receipt and receipt.get("status") == 1)
        return {
            **base,
            "status": "anchored" if verified else "failed",
            "verified": verified,
            "tx_hash": tx_hash,
            "block_hash": receipt.get("blockHash").hex() if receipt.get("blockHash") else None,
            "block_number": int(receipt.get("blockNumber")) if receipt.get("blockNumber") is not None else None,
            "timestamp": _now_iso(),
            "storage_ref": f"cid-{_sha256(content_hash_hex)[:24]}",
            "explorer_url": _tx_link(tx_hash, cfg["explorer_base"]),
            "error": None if verified else "Transaction reverted",
        }
    except Exception as exc:
        return {
            **base,
            "status": "pending_error",
            "verified": False,
            "tx_hash": None,
            "block_hash": None,
            "block_number": None,
            "timestamp": _now_iso(),
            "storage_ref": None,
            "explorer_url": None,
            "error": str(exc),
        }


def link_listing_ethereum(dpp_id: str, listing_id: str) -> Dict:
    return anchor_dpp_ethereum({"event": "link_listing", "dpp_id": dpp_id, "listing_id": listing_id})
