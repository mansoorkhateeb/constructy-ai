"""Recommendation Route - complete waste handling recommendations (deprecated)."""
from fastapi import APIRouter, HTTPException
from models.waste import WasteInput, RecommendResponse
from services.fingerprint import generate_fingerprint
from services.decision import get_recommendation, calculate_estimated_value, calculate_co2_savings
from services.routing import choose_best_route
from services.blockchain import record_waste_transaction

router = APIRouter(prefix="/recommend", tags=["Recommendations"])


@router.post("", response_model=RecommendResponse, summary="Get waste handling recommendation")
async def recommend_handling(waste_input: WasteInput) -> RecommendResponse:
    """Get comprehensive recommendation with fingerprint, action, routing, and impact metrics.

    Deprecated in final MVP. Prefer POST /classify, POST /decide, POST /create-batch.
    """
    # Updated for final realistic MVP - Caveat fixes applied
    # Legacy recommendation + blockchain route retained for compatibility.
    try:
        fingerprint = generate_fingerprint(waste_input)
        recommendation = get_recommendation(fingerprint)
        route = choose_best_route(fingerprint, waste_input.location)
        estimated_value = calculate_estimated_value(fingerprint, waste_input.quantity)
        co2_saved = calculate_co2_savings(fingerprint, waste_input.quantity)
        blockchain_proof = record_waste_transaction(
            waste_input=waste_input,
            fingerprint=fingerprint,
            recommendation=recommendation,
            route=route,
            estimated_value=estimated_value,
            co2_saved=co2_saved,
        )
        
        return RecommendResponse(
            fingerprint=fingerprint,
            recommendation=recommendation,
            route=route,
            estimated_value=estimated_value,
            co2_saved=co2_saved,
            blockchain=blockchain_proof,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid input: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Recommendation failed: {str(e)}")
