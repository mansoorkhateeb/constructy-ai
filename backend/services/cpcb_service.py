from __future__ import annotations

import hashlib
import json
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional
from uuid import uuid4

from models.waste import CPCBManifestJSON

try:
    from fpdf import FPDF
except Exception:  # pragma: no cover
    FPDF = None


MANIFEST_DIR = Path(__file__).parent.parent / "data" / "manifests"
MANIFEST_INDEX = Path(__file__).parent.parent / "data" / "cpcb_manifests.json"


def _now_iso() -> str:
    return datetime.utcnow().replace(microsecond=0).isoformat() + "Z"


def _load_manifest_rows() -> List[Dict[str, Any]]:
    MANIFEST_INDEX.parent.mkdir(parents=True, exist_ok=True)
    if not MANIFEST_INDEX.exists():
        return []
    with open(MANIFEST_INDEX, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return []


def _save_manifest_rows(rows: List[Dict[str, Any]]) -> None:
    with open(MANIFEST_INDEX, "w", encoding="utf-8") as f:
        json.dump(rows, f, indent=2)


def _photo_hash(candidate: Optional[str]) -> Optional[str]:
    if not candidate:
        return None
    return hashlib.sha256(candidate.encode("utf-8")).hexdigest()


def build_manifest_json(
    *,
    batch: Dict[str, Any],
    verification: Dict[str, Any],
    notes: Optional[str],
) -> CPCBManifestJSON:
    generated_at = _now_iso()
    decision = batch.get("decision") or {}
    payload_details = batch.get("cpcb_details") or {}
    waste_subcategory = payload_details.get("waste_category") or batch.get("subcategory") or "Unknown"
    photo_hash_value = batch.get("photo_hash") or _photo_hash(batch.get("photo_name"))
    return CPCBManifestJSON(
        generated_at=generated_at,
        batch={
            "batch_id": batch.get("batch_id"),
            "waste_category": batch.get("primary_category", "Unknown"),
            "waste_subcategory": waste_subcategory,
            "quantity_tons": batch.get("quantity_tons", 0),
            "photo_hash": photo_hash_value,
        },
        contractor={
            "verification_status": verification.get("status", "pending"),
            "cpcb_registration_number": verification.get("cpcb_registration_number"),
            "gstin": verification.get("gstin"),
            "mobile_number": verification.get("mobile_number"),
        },
        decision={
            "action": decision.get("action"),
            "reasoning": decision.get("reasoning"),
            "economic_value_inr": decision.get("economic_value_inr", 0),
            "co2_savings_kg": decision.get("co2_savings_kg", 0),
        },
        compliance={
            "compliance_mode": bool(batch.get("compliance_mode", False)),
            "dpp_id": batch.get("dpp_id"),
            "blockchain_hash": batch.get("blockchain_hash"),
            "generated_by": "Constructy AI",
        },
        notes=notes,
    )


def generate_manifest_pdf(
    *,
    manifest_id: str,
    cpcb_json: CPCBManifestJSON,
) -> Path:
    MANIFEST_DIR.mkdir(parents=True, exist_ok=True)
    pdf_path = MANIFEST_DIR / f"{manifest_id}.pdf"
    if FPDF is None:
        with open(pdf_path.with_suffix(".txt"), "w", encoding="utf-8") as f:
            f.write(cpcb_json.model_dump_json(indent=2))
        return pdf_path.with_suffix(".txt")

    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=14)
    pdf.add_page()

    def write_line(text: str, *, line_h: float = 6.0) -> None:
        pdf.set_x(pdf.l_margin)
        available_width = max(10.0, pdf.w - pdf.l_margin - pdf.r_margin)
        rendered = str(text).replace("\r", " ")
        try:
            pdf.multi_cell(available_width, line_h, rendered, new_x="LMARGIN", new_y="NEXT")
        except TypeError:
            pdf.multi_cell(available_width, line_h, rendered)
            pdf.set_x(pdf.l_margin)

    pdf.set_font("Helvetica", "B", 16)
    pdf.set_x(pdf.l_margin)
    pdf.cell(0, 10, "CPCB C&D Waste Manifest", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.set_x(pdf.l_margin)
    pdf.cell(0, 7, f"Manifest ID: {manifest_id}", ln=True)
    pdf.set_x(pdf.l_margin)
    pdf.cell(0, 7, f"Generated At: {cpcb_json.generated_at}", ln=True)
    pdf.ln(2)

    def section(title: str):
        pdf.set_font("Helvetica", "B", 12)
        pdf.set_x(pdf.l_margin)
        pdf.cell(0, 8, title, ln=True)
        pdf.set_font("Helvetica", "", 10)

    section("Batch Details")
    batch = cpcb_json.batch
    write_line(f"Batch ID: {batch.get('batch_id')}")
    write_line(f"Waste Category: {batch.get('waste_category')}")
    write_line(f"Waste Subcategory: {batch.get('waste_subcategory')}")
    write_line(f"Quantity (tons): {batch.get('quantity_tons')}")
    write_line(f"Photo Hash: {batch.get('photo_hash') or 'n/a'}")
    pdf.ln(1)

    section("Contractor Verification")
    contractor = cpcb_json.contractor
    write_line(f"CPCB Registration ID: {contractor.get('cpcb_registration_number') or 'n/a'}")
    write_line(f"GSTIN: {contractor.get('gstin') or 'n/a'}")
    write_line(f"Mobile: {contractor.get('mobile_number') or 'n/a'}")
    write_line(f"Verification Status: {contractor.get('verification_status')}")
    pdf.ln(1)

    section("AI Decision & Impact")
    decision = cpcb_json.decision
    write_line(f"AI Decision: {decision.get('action')}")
    write_line(f"Economic Value (INR): {decision.get('economic_value_inr')}")
    write_line(f"CO2 Savings (kg): {decision.get('co2_savings_kg')}")
    write_line(f"Reasoning: {decision.get('reasoning')}")
    pdf.ln(1)

    section("Compliance Metadata")
    compliance = cpcb_json.compliance
    write_line(f"DPP ID: {compliance.get('dpp_id') or 'n/a'}")
    write_line(f"Blockchain Hash: {compliance.get('blockchain_hash') or 'n/a'}")
    if cpcb_json.notes:
        write_line(f"Notes: {cpcb_json.notes}")
    pdf.ln(4)

    pdf.set_font("Helvetica", "I", 9)
    pdf.set_x(pdf.l_margin)
    pdf.cell(0, 8, "Generated by Constructy AI", ln=True, align="R")
    pdf.output(str(pdf_path))
    return pdf_path


def save_manifest_row(row: Dict[str, Any]) -> None:
    rows = _load_manifest_rows()
    rows.append(row)
    _save_manifest_rows(rows)


def list_manifest_rows() -> List[Dict[str, Any]]:
    rows = _load_manifest_rows()
    rows.sort(key=lambda x: str(x.get("generated_at", "")), reverse=True)
    return rows


def generate_manifest(
    *,
    batch: Dict[str, Any],
    verification: Dict[str, Any],
    notes: Optional[str],
) -> Dict[str, Any]:
    manifest_id = f"MNF-{uuid4().hex[:10].upper()}"
    cpcb_json = build_manifest_json(batch=batch, verification=verification, notes=notes)
    pdf_path = generate_manifest_pdf(manifest_id=manifest_id, cpcb_json=cpcb_json)
    row = {
        "manifest_id": manifest_id,
        "batch_id": batch.get("batch_id"),
        "generated_at": cpcb_json.generated_at,
        "pdf_file_name": pdf_path.name,
        "pdf_url": f"/cpcb/manifests/{pdf_path.name}",
        "cpcb_json": cpcb_json.model_dump(),
    }
    save_manifest_row(row)
    return row

