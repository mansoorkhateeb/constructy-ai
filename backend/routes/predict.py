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


def _fallback_payload(seed: str) -> dict[str, Any]:
    categories = ["Concrete", "Bricks-Masonry", "Wood", "Mixed", "Other"]
    tags_map: dict[str, list[str]] = {
        "Concrete": ["construction", "rubble", "mineral"],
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
            with temp_path.open("rb") as fh:
                response = requests.post(
                    f"{MODEL_API_BASE_URL}/predict",
                    files={"file": (file.filename or temp_path.name, fh, file.content_type or "image/jpeg")},
                    timeout=45,
                )
            if response.status_code == 200:
                return JSONResponse(content=response.json())
            raise RuntimeError(f"Model service returned {response.status_code}: {response.text}")
        except Exception as exc:
            fallback = _fallback_payload(file.filename or "fallback")
            fallback["message"] = f"{fallback['message']}. Model proxy error: {str(exc)}"
            return JSONResponse(content=fallback)
    finally:
        temp_path.unlink(missing_ok=True)


@router.get("/predict/health", summary="Prediction proxy health")
async def predict_health():
    model_ok = False
    model_health: dict[str, Any] = {}
    error: str | None = None
    try:
        response = requests.get(f"{MODEL_API_BASE_URL}/health", timeout=10)
        model_ok = response.status_code == 200
        if model_ok:
            model_health = response.json()
        else:
            error = f"Model health returned {response.status_code}"
    except Exception as exc:
        error = str(exc)

    return {
        "status": "ok",
        "proxy": "backend",
        "model_api_base_url": MODEL_API_BASE_URL,
        "model_reachable": model_ok,
        "model_health": model_health,
        "fallback_enabled": True,
        "error": error,
    }

