from __future__ import annotations

import json
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any, Dict, Optional

from models.waste import ContractorVerificationInput, ContractorVerificationRecord, VerificationStatus


OTP_FILE = Path(__file__).parent.parent / "data" / "otp_sessions.json"
VERIFICATION_FILE = Path(__file__).parent.parent / "data" / "contractor_verifications.json"
DEMO_OTP = "123456"


def _now_iso() -> str:
    return datetime.utcnow().replace(microsecond=0).isoformat() + "Z"


def _expiry_iso(minutes: int = 5) -> str:
    return (datetime.utcnow() + timedelta(minutes=minutes)).replace(microsecond=0).isoformat() + "Z"


def _load_json(path: Path) -> list[dict]:
    path.parent.mkdir(parents=True, exist_ok=True)
    if not path.exists():
        return []
    with open(path, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except json.JSONDecodeError:
            return []


def _save_json(path: Path, rows: list[dict]) -> None:
    with open(path, "w", encoding="utf-8") as f:
        json.dump(rows, f, indent=2)


def send_otp(mobile_number: str, purpose: str) -> Dict[str, Any]:
    rows = _load_json(OTP_FILE)
    row = {
        "mobile_number": mobile_number,
        "purpose": purpose,
        "otp": DEMO_OTP,
        "verified": False,
        "expires_at": _expiry_iso(10),
        "created_at": _now_iso(),
    }
    rows = [x for x in rows if str(x.get("mobile_number")) != mobile_number]
    rows.append(row)
    _save_json(OTP_FILE, rows)
    return row


def verify_otp(mobile_number: str, otp: str) -> bool:
    rows = _load_json(OTP_FILE)
    ok = False
    for row in rows:
        if str(row.get("mobile_number")) != mobile_number:
            continue
        if str(row.get("otp")) == otp.strip():
            row["verified"] = True
            row["verified_at"] = _now_iso()
            ok = True
    _save_json(OTP_FILE, rows)
    return ok


def is_mobile_verified(mobile_number: str) -> bool:
    rows = _load_json(OTP_FILE)
    for row in rows:
        if str(row.get("mobile_number")) == mobile_number:
            return bool(row.get("verified"))
    return False


def save_contractor_verification(user_key: str, payload: ContractorVerificationInput) -> ContractorVerificationRecord:
    rows = _load_json(VERIFICATION_FILE)
    is_verified = payload.otp_verified and (not payload.is_pro_tier or bool(payload.cpcb_registration_number))
    record = ContractorVerificationRecord(
        **payload.model_dump(),
        status=VerificationStatus.VERIFIED if is_verified else VerificationStatus.PENDING,
        verified_at=_now_iso() if is_verified else None,
    )
    row = {"user_key": user_key, **record.model_dump()}
    rows = [x for x in rows if str(x.get("user_key")) != user_key]
    rows.append(row)
    _save_json(VERIFICATION_FILE, rows)
    return record


def get_contractor_verification(user_key: str) -> Optional[ContractorVerificationRecord]:
    rows = _load_json(VERIFICATION_FILE)
    for row in rows:
        if str(row.get("user_key")) == user_key:
            payload = {k: v for k, v in row.items() if k != "user_key"}
            return ContractorVerificationRecord(**payload)
    return None

