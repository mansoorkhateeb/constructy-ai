# Updated for final realistic MVP - Caveat fixes applied
"""
In-memory OLX-style marketplace service.
"""

from __future__ import annotations

import json
from datetime import datetime, timedelta
from pathlib import Path
from typing import List, Dict, Optional
from uuid import uuid4

from models.waste import MarketplaceCreateRequest, MarketplaceListing
from services.audit_trail import add_audit_event


DATA_FILE = Path(__file__).parent.parent / "data" / "marketplace_listings.json"
INQUIRY_FILE = Path(__file__).parent.parent / "data" / "marketplace_inquiries.json"


def _now_iso() -> str:
    return datetime.utcnow().replace(microsecond=0).isoformat() + "Z"


def _load_json(path: Path) -> List[Dict]:
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        return []
    with open(path, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return []


def _save_json(path: Path, data: List[Dict]) -> None:
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


def create_listing(payload: MarketplaceCreateRequest) -> MarketplaceListing:
    listings = _load_json(DATA_FILE)
    listing_id = f"LST-{uuid4().hex[:10].upper()}"
    asking = payload.asking_price_inr if payload.asking_price_inr is not None else payload.suggested_price_inr

    listing = MarketplaceListing(
        listing_id=listing_id,
        batch_id=payload.batch_id,
        title=payload.title,
        description=payload.description,
        primary_category=payload.primary_category,
        subcategory=payload.subcategory,
        quantity_tons=payload.quantity_tons,
        location=payload.location,
        seller_name=payload.seller_name,
        seller_phone=payload.seller_phone,
        asking_price_inr=asking,
        suggested_price_inr=payload.suggested_price_inr,
        compliance_mode=payload.compliance_mode,
        dpp_enabled=payload.dpp_enabled,
        blockchain_hash=payload.blockchain_hash,
        photo_url=payload.photo_url,
        is_boosted=False,
        boost_expires_at=None,
        boost_fee_inr=None,
        status="active",
        created_at=_now_iso(),
        verification_status=payload.verification_status or ("verified" if payload.compliance_mode else "pending"),
    )
    listings.append(listing.model_dump())
    _save_json(DATA_FILE, listings)
    add_audit_event(
        payload.batch_id,
        "Listed",
        details={"listing_id": listing_id, "title": payload.title},
    )
    return listing


def list_listings(
    category: Optional[str] = None,
    location: Optional[str] = None,
    include_inactive: bool = False,
    seller_phone: Optional[str] = None,
) -> List[MarketplaceListing]:
    records = _load_json(DATA_FILE)
    out: List[MarketplaceListing] = []
    now = datetime.utcnow()
    for row in records:
        exp = row.get("boost_expires_at")
        if exp:
            try:
                if datetime.fromisoformat(str(exp).replace("Z", "")) < now:
                    row["is_boosted"] = False
                    row["boost_expires_at"] = None
            except ValueError:
                row["is_boosted"] = False
                row["boost_expires_at"] = None
        if category and str(row.get("primary_category", "")).lower() != category.lower():
            continue
        if location and location.lower() not in str(row.get("location", "")).lower():
            continue
        if seller_phone and str(row.get("seller_phone", "")) != seller_phone:
            continue
        if not include_inactive and row.get("status") != "active":
            continue
        out.append(MarketplaceListing(**row))
    out.sort(key=lambda r: (r.is_boosted, r.created_at), reverse=True)
    _save_json(DATA_FILE, records)
    return out


def get_listing(listing_id: str) -> Optional[MarketplaceListing]:
    records = _load_json(DATA_FILE)
    for row in records:
        if row.get("listing_id") == listing_id:
            return MarketplaceListing(**row)
    return None


def add_inquiry(listing_id: str, buyer_name: str, buyer_phone: str, message: str) -> Dict:
    inquiries = _load_json(INQUIRY_FILE)
    listing = get_listing(listing_id)
    row = {
        "inquiry_id": f"INQ-{uuid4().hex[:10].upper()}",
        "listing_id": listing_id,
        "buyer_name": buyer_name,
        "buyer_phone": buyer_phone,
        "message": message,
        "response_status": "received",
        "response_contact_phone": listing.seller_phone if listing else None,
        "response_message": "Seller response: Received your inquiry.",
        "created_at": _now_iso(),
    }
    inquiries.append(row)
    _save_json(INQUIRY_FILE, inquiries)
    add_audit_event(listing.batch_id if listing else listing_id, "Inquired", details={"buyer_name": buyer_name, "buyer_phone": buyer_phone})
    return row


def list_inquiries(
    listing_id: Optional[str] = None,
    seller_phone: Optional[str] = None,
    buyer_phone: Optional[str] = None,
) -> List[Dict]:
    inquiries = _load_json(INQUIRY_FILE)
    if not listing_id and not seller_phone:
        return sorted(inquiries, key=lambda x: x.get("created_at", ""), reverse=True)

    listings = _load_json(DATA_FILE)
    listing_to_phone = {str(x.get("listing_id")): str(x.get("seller_phone", "")) for x in listings}
    out: List[Dict] = []
    for row in inquiries:
        lid = str(row.get("listing_id"))
        if listing_id and lid != listing_id:
            continue
        if seller_phone and listing_to_phone.get(lid) != seller_phone:
            continue
        if buyer_phone and str(row.get("buyer_phone", "")) != buyer_phone:
            continue
        out.append(row)
    out.sort(key=lambda x: x.get("created_at", ""), reverse=True)
    return out


def mark_sold(listing_id: str) -> Optional[MarketplaceListing]:
    rows = _load_json(DATA_FILE)
    found: Optional[MarketplaceListing] = None
    for row in rows:
        if row.get("listing_id") == listing_id:
            row["status"] = "sold"
            found = MarketplaceListing(**row)
            break
    if found:
        _save_json(DATA_FILE, rows)
        add_audit_event(found.batch_id, "Processed", details={"listing_id": listing_id, "status": "sold"})
    return found


def boost_listing(listing_id: str, days: int, fee_inr: float) -> Optional[MarketplaceListing]:
    rows = _load_json(DATA_FILE)
    found: Optional[MarketplaceListing] = None
    expires = (datetime.utcnow() + timedelta(days=days)).replace(microsecond=0).isoformat() + "Z"
    for row in rows:
        if row.get("listing_id") == listing_id:
            row["is_boosted"] = True
            row["boost_expires_at"] = expires
            row["boost_fee_inr"] = fee_inr
            found = MarketplaceListing(**row)
            break
    if found:
        _save_json(DATA_FILE, rows)
    return found

