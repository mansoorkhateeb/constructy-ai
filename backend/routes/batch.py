"""
POST /create-batch endpoint - Create batch record with QR.
Updated for final realistic MVP - Caveat fixes applied
"""

import json
import os
import uuid
from datetime import datetime
from fastapi import APIRouter, HTTPException
from models.waste import CreateBatchRequest, BatchRecord, DPPRegisterRequest, DecisionResult
from services.decision_engine import get_decision
from services.dpp import register_dpp

router = APIRouter(prefix="/create-batch", tags=["Batch"])


def _generate_batch_id() -> str:
    """Generate unique batch ID."""
    return f"BATCH-{datetime.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:8].upper()}"


def _verify_url(dpp_id: str) -> str:
    base = os.getenv("VERIFY_BASE_URL", "http://localhost:3000")
    return f"{base.rstrip('/')}/verify/{dpp_id}"


def _generate_qr_data(dpp_id: str) -> str:
    """
    Generate minimal QR pointer payload for public verification.
    """
    verify_url = _verify_url(dpp_id)
    return json.dumps({"v": 1, "dpp_id": dpp_id, "verify_url": verify_url})


def _generate_blockchain_hash(batch_id: str, compliance_mode: bool) -> str:
    """
    Generate mock blockchain hash if compliance_mode=true.
    In production, this would interact with Ethereum via ethers.js (backend).
    """
    if not compliance_mode:
        return None

    # Mock hash: SHA256(batch_id + timestamp)
    import hashlib

    hash_input = f"{batch_id}-{datetime.now().isoformat()}".encode()
    return "0x" + hashlib.sha256(hash_input).hexdigest()


@router.post("", response_model=BatchRecord, summary="Create new waste batch")
async def create_batch(request: CreateBatchRequest) -> BatchRecord:
    """
    Create a new batch record with decision and QR code.

    Compliance mode (optional):
    - When true: generates blockchain hash (mock) and enables export to CPCB
    - When false: simple local QR + JSON only

    **Notes:**
    - QR data is JSON (not image) — frontend handles rendering
    - Blockchain integration is optional (compliance mode only)
    - All pricing based on Karnataka market data (2024)
    """
    try:
        # Generate batch ID
        batch_id = _generate_batch_id()

        # Get decision from engine
        decision = get_decision(
            primary_category=request.primary_category,
            subcategory=request.subcategory,
            metal_presence=request.metal_presence,
            contamination=request.contamination,
            quantity_tons=request.quantity_tons,
        )

        dpp_record = register_dpp(
            DPPRegisterRequest(
                batch_id=batch_id,
                material_category=request.primary_category,
                quantity_tons=request.quantity_tons,
                location=request.location,
                owner=request.cpcb_details.occupier_name if request.cpcb_details else "Batch Owner",
            )
        )

        # Generate QR data pointer
        qr_data = _generate_qr_data(dpp_record.dpp_id)

        # Optional blockchain hash (compliance mode only)
        blockchain_hash = _generate_blockchain_hash(batch_id, request.compliance_mode)

        return BatchRecord(
            batch_id=batch_id,
            qr_data=qr_data,
            decision=decision,
            compliance_mode=request.compliance_mode,
            blockchain_hash=dpp_record.chain_tx_hash or blockchain_hash,
            cpcb_details=request.cpcb_details,
            dpp_id=dpp_record.dpp_id,
            dpp_verification_status=dpp_record.verification_status,
            dpp_verify_url=_verify_url(dpp_record.dpp_id),
            dpp_error=dpp_record.chain_error,
        )

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Batch creation failed: {str(e)}")
