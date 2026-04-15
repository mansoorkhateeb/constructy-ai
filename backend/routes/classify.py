"""
POST /classify endpoint - AI suggestion for material classification.
Updated for final realistic MVP - Caveat fixes applied
"""

from fastapi import APIRouter, HTTPException
from models.waste import (
    ClassifyRequest,
    ClassifyResponse,
    SUBCATEGORIES,
)
from services.classification import suggest_from_category

router = APIRouter(prefix="/classify", tags=["Classification"])


@router.post("", response_model=ClassifyResponse, summary="Get AI classification suggestion")
async def classify_material(request: ClassifyRequest) -> ClassifyResponse:
    """
    Suggest a subcategory and tags based on primary category.

    The suggestion is NOT binding — user must confirm/edit before creating batch.
    Image is optional; primary_category is required.

    **Note:** AI suggestion only. User confirmation required.
    Trained on CDW-Seg dataset patterns.
    """
    try:
        primary_str = request.primary_category.value

        # Get available subcategories
        available_subs = SUBCATEGORIES.get(primary_str, [])
        if not available_subs:
            raise ValueError(f"Unknown primary category: {primary_str}")

        # Generate AI suggestion (PyTorch-ready service with fallback heuristic)
        suggestion = suggest_from_category(primary_str, request.image_base64)

        return ClassifyResponse(
            suggestion=suggestion,
            available_subcategories=available_subs,
        )

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Classification failed: {str(e)}")
