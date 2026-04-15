from __future__ import annotations

from fastapi import APIRouter

from models.waste import AuditTrailResponse, AuditTrailEntry, AuditStakeholderDemoRequest
from services.audit_trail import get_audit_history, add_audit_event


router = APIRouter(tags=["Audit"])


@router.get("/audit-trail/{batch_id}", response_model=AuditTrailResponse, summary="Get audit trail by batch")
async def get_audit_trail(batch_id: str) -> AuditTrailResponse:
    rows = get_audit_history(batch_id)
    history = [AuditTrailEntry(**row) for row in rows]
    return AuditTrailResponse(batch_id=batch_id, count=len(history), history=history)


@router.post("/audit-trail/demo-transport", response_model=AuditTrailResponse, summary="Add transporter demo events")
async def add_demo_transport(payload: AuditStakeholderDemoRequest) -> AuditTrailResponse:
    batch_id = payload.batch_id.strip()
    add_audit_event(
        batch_id,
        "Transporter Assigned",
        actor=payload.actor,
        details={
            "stakeholder_type": "transporter",
            "name": payload.transporter_name,
            "vehicle_number": payload.transporter_vehicle_number,
            "status": "assigned",
        },
    )
    add_audit_event(
        batch_id,
        "In Transit",
        actor=payload.actor,
        details={
            "stakeholder_type": "transporter",
            "name": payload.transporter_name,
            "vehicle_number": payload.transporter_vehicle_number,
            "status": "in_transit",
        },
    )
    rows = get_audit_history(batch_id)
    history = [AuditTrailEntry(**row) for row in rows]
    return AuditTrailResponse(batch_id=batch_id, count=len(history), history=history)


@router.post("/audit-trail/demo-processing", response_model=AuditTrailResponse, summary="Add processor demo events")
async def add_demo_processing(payload: AuditStakeholderDemoRequest) -> AuditTrailResponse:
    batch_id = payload.batch_id.strip()
    add_audit_event(
        batch_id,
        "Received by Processor",
        actor=payload.actor,
        details={
            "stakeholder_type": "processor",
            "name": payload.processor_name,
            "facility": payload.processor_facility,
            "status": "received",
        },
    )
    add_audit_event(
        batch_id,
        "Processed",
        actor=payload.actor,
        details={
            "stakeholder_type": "processor",
            "name": payload.processor_name,
            "facility": payload.processor_facility,
            "status": "processed",
        },
    )
    rows = get_audit_history(batch_id)
    history = [AuditTrailEntry(**row) for row in rows]
    return AuditTrailResponse(batch_id=batch_id, count=len(history), history=history)

