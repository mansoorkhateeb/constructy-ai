"""
POST /predict endpoint - proxy to model service (port 8001 by default).
"""

from __future__ import annotations

import os
import shutil
import tempfile
from pathlib import Path
from typing import Any

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse
import requests

router = APIRouter(tags=["Prediction"])

MODEL_API_BASE_URL = os.getenv("MODEL_API_BASE_URL", "http://127.0.0.1:8001").rstrip("/")
VALID_CATEGORIES = {"Concrete", "Metal", "Bricks-Masonry", "Wood", "Mixed", "Other"}


def _candidate_model_base_urls() -> list[str]:
    urls = [MODEL_API_BASE_URL]
    if "127.0.0.1" in MODEL_API_BASE_URL:
        urls.append(MODEL_API_BASE_URL.replace("127.0.0.1", "localhost"))
    elif "localhost" in MODEL_API_BASE_URL:
        urls.append(MODEL_API_BASE_URL.replace("localhost", "127.0.0.1"))
    # preserve order while removing duplicates
    unique: list[str] = []
    for url in urls:
        if url not in unique:
            unique.append(url)
    return unique


def _fallback_payload(seed: str) -> dict[str, Any]:
    categories = ["Concrete", "Metal", "Bricks-Masonry", "Wood", "Mixed", "Other"]
    tags_map: dict[str, list[str]] = {
        "Concrete": ["construction", "rubble", "mineral"],
        "Metal": ["scrap", "alloy", "recyclable"],
        "Bricks-Masonry": ["masonry", "brick", "demolition"],
        "Wood": ["timber", "organic", "reusable"],
        "Mixed": ["mixed-stream", "manual-sort-needed", "site-waste"],
        "Other": ["unclassified", "review-required"],
    }
    idx = sum(ord(ch) for ch in seed) % len(categories)
    category = categories[idx]
    return {
        "status": "success",
        "category": category,
        "tags": tags_map[category],
        "confidence": 0.41,
        "message": f"Fallback prediction: {category}",
        "fallback_used": True,
        "model_reachable": False,
    }


def _normalize_prediction_payload(data: Any, *, base_url: str) -> dict[str, Any]:
    if not isinstance(data, dict):
        raise ValueError("Model response was not a JSON object")

    raw_category = str(data.get("category", "")).strip()
    category_map = {c.lower(): c for c in VALID_CATEGORIES}
    category = category_map.get(raw_category.lower())
    if not category:
        raise ValueError(f"Model response had invalid category: {raw_category!r}")

    raw_tags = data.get("tags")
    if isinstance(raw_tags, list):
        tags = [str(tag).strip() for tag in raw_tags if str(tag).strip()]
    else:
        tags = []

    try:
        confidence = float(data.get("confidence", 0.0))
    except (TypeError, ValueError):
        confidence = 0.0
    confidence = max(0.0, min(confidence, 1.0))

    message = str(data.get("message") or f"Detected as {category}").strip()
    status = str(data.get("status") or "success")

    return {
        "status": status,
        "category": category,
        "tags": tags,
        "confidence": confidence,
        "message": message,
        "fallback_used": bool(data.get("fallback_used", False)),
        "model_reachable": True,
        "model_api_base_url": base_url,
    }


@router.post("/predict", summary="Upload waste image and predict category + tags")
async def predict_waste(file: UploadFile = File(...)):
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image")

    suffix = Path(file.filename or "upload.jpg").suffix or ".jpg"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        shutil.copyfileobj(file.file, tmp)
        temp_path = Path(tmp.name)

    try:
        try:
            last_error: Exception | None = None
            for base_url in _candidate_model_base_urls():
                try:
                    with temp_path.open("rb") as fh:
                        response = requests.post(
                            f"{base_url}/predict",
                            files={"file": (file.filename or temp_path.name, fh, file.content_type or "image/jpeg")},
                            timeout=45,
                        )
                    if response.status_code == 200:
                        data = response.json()
                        normalized = _normalize_prediction_payload(data, base_url=base_url)
                        return JSONResponse(content=normalized)
                    last_error = RuntimeError(f"Model service returned {response.status_code}: {response.text}")
                except Exception as exc:
                    last_error = exc
            raise RuntimeError(str(last_error) if last_error else "Model proxy failed")
        except Exception as exc:
            fallback = _fallback_payload(file.filename or "fallback")
            fallback["message"] = f"{fallback['message']}. Model proxy error: {str(exc)}"
            fallback["model_api_base_url"] = MODEL_API_BASE_URL
            return JSONResponse(content=fallback)
    finally:
        temp_path.unlink(missing_ok=True)


@router.get("/predict/health", summary="Prediction proxy health")
async def predict_health():
    model_ok = False
    model_health: dict[str, Any] = {}
    error: str | None = None
    used_url = MODEL_API_BASE_URL
    for base_url in _candidate_model_base_urls():
        used_url = base_url
        try:
            response = requests.get(f"{base_url}/health", timeout=10)
            model_ok = response.status_code == 200
            if model_ok:
                model_health = response.json()
                error = None
                break
            error = f"Model health returned {response.status_code}"
        except Exception as exc:
            error = str(exc)

    return {
        "status": "ok",
        "proxy": "backend",
        "model_api_base_url": used_url,
        "model_reachable": model_ok,
        "model_health": model_health,
        "fallback_enabled": True,
        "error": error,
    }

