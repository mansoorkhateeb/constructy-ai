# Updated for final realistic MVP - Caveat fixes applied
"""
DPP routes for Web3.0 compliance mode (chain anchored).
"""

from fastapi import APIRouter, HTTPException

from models.waste import (
    DPPRegisterRequest,
    DPPRecord,
    DPPVerifyResponse,
    DPPVerifyQrRequest,
    DPPLinkListingRequest,
    DPPLinkListingResponse,
)
from services.dpp import register_dpp, get_dpp_by_batch, verify_dpp_record, link_dpp_listing, verify_dpp_qr_payload

router = APIRouter(prefix="/dpp", tags=["dpp"])


@router.post("/register", response_model=DPPRecord, summary="Register mock DPP")
async def register(payload: DPPRegisterRequest) -> DPPRecord:
    return register_dpp(payload)


@router.get("/batch/{batch_id}", response_model=DPPRecord, summary="Get DPP by batch")
async def by_batch(batch_id: str) -> DPPRecord:
    rec = get_dpp_by_batch(batch_id)
    if rec is None:
        raise HTTPException(status_code=404, detail="DPP record not found")
    return rec


@router.get("/verify/{dpp_id}", response_model=DPPVerifyResponse, summary="Verify DPP blockchain anchor")
async def verify(dpp_id: str) -> DPPVerifyResponse:
    res = verify_dpp_record(dpp_id)
    if not res.get("found"):
        raise HTTPException(status_code=404, detail="DPP record not found")
    return DPPVerifyResponse(**res)


@router.post("/verify-qr", response_model=DPPVerifyResponse, summary="Verify DPP from QR payload")
async def verify_qr(payload: DPPVerifyQrRequest) -> DPPVerifyResponse:
    res = verify_dpp_qr_payload(payload.qr_data)
    if not res.get("found"):
        detail = res.get("error") or "DPP record not found"
        status_code = 400 if detail.startswith("Invalid QR payload") else 404
        raise HTTPException(status_code=status_code, detail=detail)
    return DPPVerifyResponse(**res)


@router.post("/link-listing", response_model=DPPLinkListingResponse, summary="Link DPP to listing")
async def link_listing(payload: DPPLinkListingRequest) -> DPPLinkListingResponse:
    rec = link_dpp_listing(payload.dpp_id, payload.listing_id)
    if rec is None:
        raise HTTPException(status_code=404, detail="DPP record not found")
    return DPPLinkListingResponse(
        dpp_id=rec.dpp_id,
        listing_id=rec.listing_id or payload.listing_id,
        verification_status=rec.verification_status,
        chain_tx_hash=rec.listing_link_tx_hash or rec.chain_tx_hash,
        linked=True,
    )

