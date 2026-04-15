"""Analyze Route - endpoint for waste analysis (deprecated)."""
from fastapi import APIRouter, HTTPException
from models.waste import WasteInput, AnalyzeResponse
from services.fingerprint import generate_fingerprint

router = APIRouter(prefix="/analyze", tags=["Analysis"])


@router.post("", response_model=AnalyzeResponse, summary="Analyze waste material")
async def analyze_waste(waste_input: WasteInput) -> AnalyzeResponse:
    """Analyze construction waste and generate material fingerprint.

    Deprecated in final MVP. Prefer POST /classify + POST /decide.
    """
    # Updated for final realistic MVP - Caveat fixes applied
    # Legacy heavy-style fingerprint flow retained for backwards compatibility.
    try:
        fingerprint = generate_fingerprint(waste_input)
        input_summary = {
            "type": waste_input.type.value,
            "quantity_tons": waste_input.quantity,
            "condition": waste_input.condition.value,
            "location": waste_input.location
        }
        return AnalyzeResponse(fingerprint=fingerprint, input_summary=input_summary)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid input: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")
