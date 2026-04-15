"""
POST /predict endpoint - OpenCLIP-style image prediction integration.
"""

from __future__ import annotations

import sys
import shutil
import tempfile
from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel, Field

router = APIRouter(prefix="/predict", tags=["Prediction"])

_predictor: Optional[Any] = None
_predictor_import_error: Optional[str] = None
_predictor_cls: Optional[Any] = None

_src_dir = Path(__file__).resolve().parents[1] / "src"
if str(_src_dir) not in sys.path:
    sys.path.append(str(_src_dir))

try:  # pragma: no cover - depends on optional predictor module
    from inference.predictor import Predictor as _LoadedPredictor

    _predictor_cls = _LoadedPredictor
except Exception as exc:  # pragma: no cover - explicit startup/runtime signal
    _predictor_import_error = str(exc)


class PredictResponse(BaseModel):
    status: str = "success"
    category: str
    tags: list[str] = Field(default_factory=list)
    confidence: float = 0.0
    message: str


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
        "category": category,
        "tags": tags_map[category],
        "confidence": 0.41,
    }


def _get_predictor() -> Any:
    global _predictor
    if _predictor is not None:
        return _predictor
    if _predictor_cls is None:
        detail = "Predictor module unavailable. Ensure backend/src/inference/predictor.py exists."
        if _predictor_import_error:
            detail = f"{detail} Import error: {_predictor_import_error}"
        raise RuntimeError(detail)
    _predictor = _predictor_cls()
    print("✅ OpenCLIP model loaded successfully for prediction")
    return _predictor


@router.post("", response_model=PredictResponse, summary="Predict waste category from uploaded image")
async def predict_waste(file: UploadFile = File(...)) -> PredictResponse:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image")

    suffix = Path(file.filename or "upload.jpg").suffix or ".jpg"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        shutil.copyfileobj(file.file, tmp)
        temp_path = Path(tmp.name)

    try:
        fallback_reason: Optional[str] = None
        try:
            predictor = _get_predictor()
            result = predictor.predict(str(temp_path))
        except RuntimeError as exc:
            fallback_reason = str(exc)
            result = _fallback_payload(file.filename or "fallback")
        except Exception as exc:
            fallback_reason = f"Predictor runtime error: {str(exc)}"
            result = _fallback_payload(file.filename or "fallback")

        category = str(result.get("category", "Unknown"))
        tags_raw = result.get("tags", [])
        if isinstance(tags_raw, list):
            tags = [str(tag) for tag in tags_raw]
        elif tags_raw is None:
            tags = []
        else:
            tags = [str(tags_raw)]
        confidence = round(float(result.get("confidence", 0.0)), 4)

        return PredictResponse(
            status="success",
            category=category,
            tags=tags,
            confidence=confidence,
            message=(
                f"Detected as {category}"
                if fallback_reason is None
                else f"Fallback prediction: {category}. {fallback_reason}"
            ),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(exc)}")
    finally:
        temp_path.unlink(missing_ok=True)


@router.get("/health", summary="Prediction service health")
async def predict_health() -> dict[str, Any]:
    ready = _predictor is not None or _predictor_cls is not None
    return {
        "status": "ok",
        "model": "OpenCLIP Zero-Shot",
        "predictor_ready": ready,
        "fallback_enabled": True,
        "import_error": _predictor_import_error,
    }

