"""
POST /create-batch endpoint - Create batch record with QR.
Updated for final realistic MVP - Caveat fixes applied
"""

import json
import os
import uuid
import hashlib
from datetime import datetime
from fastapi import APIRouter, HTTPException
from models.waste import CreateBatchRequest, BatchRecord, DPPRegisterRequest, DecisionResult
from services.decision_engine import get_decision
from services.dpp import register_dpp
from services.verification import is_mobile_verified, save_contractor_verification
from services.batch_registry import upsert_batch_record
from services.audit_trail import add_audit_event
from services.ethereum_dpp import anchor_dpp_ethereum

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


def _derive_verification(request: CreateBatchRequest):
    details = request.verification_details
    if not details:
        return ("pending", None)
    otp_ok = bool(details.otp_verified and is_mobile_verified(details.mobile_number))
    status = "verified" if otp_ok and (not details.is_pro_tier or bool(details.cpcb_registration_number)) else "pending"
    record = save_contractor_verification(details.mobile_number, details.model_copy(update={"otp_verified": otp_ok}))
    if status == "rejected":
        record.status = "rejected"
    return (status, record)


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
        verification_status, verification_record = _derive_verification(request)
        photo_hash = request.photo_hash or None

        if request.compliance_mode and request.verification_details and request.verification_details.anchor_audit_hash:
            anchor = anchor_dpp_ethereum(
                {
                    "event": "batch_compliance",
                    "batch_id": batch_id,
                    "verification_status": verification_status,
                    "cpcb_registration_number": (request.verification_details.cpcb_registration_number or ""),
                }
            )
            if anchor.get("tx_hash"):
                blockchain_hash = anchor.get("tx_hash")

        batch_record = BatchRecord(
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
            verification_status=verification_status,
            verification_details=verification_record,
            photo_hash=photo_hash,
        )
        upsert_batch_record(
            {
                "batch_id": batch_record.batch_id,
                "primary_category": request.primary_category.value,
                "subcategory": request.subcategory,
                "quantity_tons": request.quantity_tons,
                "location": request.location,
                "compliance_mode": request.compliance_mode,
                "cpcb_details": request.cpcb_details.model_dump() if request.cpcb_details else None,
                "decision": decision.model_dump(),
                "verification_status": verification_status,
                "verification_details": verification_record.model_dump() if verification_record else None,
                "photo_hash": photo_hash,
                "dpp_id": dpp_record.dpp_id,
                "blockchain_hash": batch_record.blockchain_hash,
                "created_at": datetime.utcnow().replace(microsecond=0).isoformat() + "Z",
            }
        )
        add_audit_event(
            batch_record.batch_id,
            "Created",
            details={"compliance_mode": request.compliance_mode, "verification_status": verification_status},
            chain_tx_hash=batch_record.blockchain_hash if request.compliance_mode else None,
        )
        add_audit_event(
            batch_record.batch_id,
            "Decided",
            details={"action": decision.action, "economic_value_inr": decision.economic_value_inr},
            chain_tx_hash=None,
        )
        return batch_record

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Batch creation failed: {str(e)}")
