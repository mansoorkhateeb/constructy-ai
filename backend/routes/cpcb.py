from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import FileResponse

from models.waste import (
    OtpSendRequest,
    OtpSendResponse,
    OtpVerifyRequest,
    OtpVerifyResponse,
    CertificateUploadResponse,
    CPCBManifestGenerateRequest,
    CPCBManifestResponse,
    CPCBManifestListResponse,
    AuditTrailResponse,
    AuditTrailEntry,
)
from services.verification import send_otp, verify_otp, get_contractor_verification
from services.batch_registry import get_batch_record
from services.cpcb_service import generate_manifest, list_manifest_rows, MANIFEST_DIR
from services.audit_trail import get_audit_history, export_audit_pdf


router = APIRouter(prefix="/cpcb", tags=["CPCB Compliance"])
otp_router = APIRouter(tags=["CPCB Compliance"])


@router.post("/send-otp", response_model=OtpSendResponse, summary="Send mock OTP for contractor verification")
async def send_otp_route(payload: OtpSendRequest) -> OtpSendResponse:
    row = send_otp(payload.mobile_number, payload.purpose)
    return OtpSendResponse(
        mobile_number=row["mobile_number"],
        otp_sent=True,
        demo_otp=row["otp"],
        expires_at=row["expires_at"],
    )


@otp_router.post("/send-otp", response_model=OtpSendResponse, include_in_schema=False)
@otp_router.post("/otp/send", response_model=OtpSendResponse, include_in_schema=False)
async def send_otp_root_alias(payload: OtpSendRequest) -> OtpSendResponse:
    return await send_otp_route(payload)


@router.post("/otp/send", response_model=OtpSendResponse, include_in_schema=False)
async def send_otp_route_alias(payload: OtpSendRequest) -> OtpSendResponse:
    return await send_otp_route(payload)


@router.post("/verify-otp", response_model=OtpVerifyResponse, summary="Verify mock OTP")
async def verify_otp_route(payload: OtpVerifyRequest) -> OtpVerifyResponse:
    ok = verify_otp(payload.mobile_number, payload.otp)
    return OtpVerifyResponse(
        mobile_number=payload.mobile_number,
        verified=ok,
        message="OTP verified" if ok else "Invalid OTP",
    )


@otp_router.post("/verify-otp", response_model=OtpVerifyResponse, include_in_schema=False)
@otp_router.post("/otp/verify", response_model=OtpVerifyResponse, include_in_schema=False)
async def verify_otp_root_alias(payload: OtpVerifyRequest) -> OtpVerifyResponse:
    return await verify_otp_route(payload)


@router.post("/otp/verify", response_model=OtpVerifyResponse, include_in_schema=False)
async def verify_otp_route_alias(payload: OtpVerifyRequest) -> OtpVerifyResponse:
    return await verify_otp_route(payload)


@router.post("/upload-certificate", response_model=CertificateUploadResponse, summary="Upload CPCB certificate file")
async def upload_certificate(file: UploadFile = File(...)) -> CertificateUploadResponse:
    MANIFEST_DIR.mkdir(parents=True, exist_ok=True)
    name = file.filename or "certificate.pdf"
    out_path = MANIFEST_DIR / f"cert-{name}"
    content = await file.read()
    with open(out_path, "wb") as f:
        f.write(content)
    return CertificateUploadResponse(file_name=out_path.name, file_url=f"/cpcb/manifests/{out_path.name}")


@router.post("/generate-manifest", response_model=CPCBManifestResponse, summary="Generate CPCB manifest PDF + JSON")
async def generate_manifest_route(payload: CPCBManifestGenerateRequest) -> CPCBManifestResponse:
    batch = get_batch_record(payload.batch_id)
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")

    verification = {}
    verification_details = batch.get("verification_details") or {}
    if verification_details.get("mobile_number"):
        user_verification = get_contractor_verification(str(verification_details.get("mobile_number")))
        if user_verification:
            verification = user_verification.model_dump()
    if not verification:
        verification = verification_details

    row = generate_manifest(batch=batch, verification=verification, notes=payload.notes)
    return CPCBManifestResponse(**row)


@router.get("/manifests", response_model=CPCBManifestListResponse, summary="List generated CPCB manifests")
async def list_manifests() -> CPCBManifestListResponse:
    rows = list_manifest_rows()
    manifests = [CPCBManifestResponse(**row) for row in rows]
    return CPCBManifestListResponse(count=len(manifests), manifests=manifests)


@router.get("/manifests/{file_name}", summary="Download generated CPCB manifest file")
async def get_manifest_file(file_name: str):
    path = MANIFEST_DIR / file_name
    if not path.exists():
        raise HTTPException(status_code=404, detail="Manifest file not found")
    media_type = "application/pdf" if path.suffix.lower() == ".pdf" else "text/plain"
    return FileResponse(path, media_type=media_type, filename=path.name)


@router.get("/audit-trail/{batch_id}", response_model=AuditTrailResponse, summary="Get compliance audit trail by batch")
async def audit_trail(batch_id: str) -> AuditTrailResponse:
    rows = get_audit_history(batch_id)
    history = [AuditTrailEntry(**row) for row in rows]
    return AuditTrailResponse(batch_id=batch_id, count=len(history), history=history)


@router.get("/audit-trail/{batch_id}/export-pdf", summary="Export compliance audit trail as PDF")
async def export_audit_trail(batch_id: str):
    batch_id_clean = batch_id.strip()
    if not batch_id_clean:
        raise HTTPException(status_code=400, detail="batch_id is required")
    path = export_audit_pdf(batch_id_clean)
    media_type = "application/pdf" if path.suffix.lower() == ".pdf" else "text/plain"
    return FileResponse(path, media_type=media_type, filename=path.name)

