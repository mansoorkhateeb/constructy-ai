"""Recommendation Route - complete waste handling recommendations."""
from fastapi import APIRouter, HTTPException
from models.waste import WasteInput, RecommendResponse
from services.fingerprint import generate_fingerprint
from services.decision import get_recommendation, calculate_estimated_value, calculate_co2_savings
from services.routing import choose_best_route

router = APIRouter(prefix="/recommend", tags=["Recommendations"])


@router.post("", response_model=RecommendResponse, summary="Get waste handling recommendation")
async def recommend_handling(waste_input: WasteInput) -> RecommendResponse:
    """Get comprehensive recommendation with fingerprint, action, routing, and impact metrics."""
    try:
        fingerprint = generate_fingerprint(waste_input)
        recommendation = get_recommendation(fingerprint)
        route = choose_best_route(fingerprint, waste_input.location)
        estimated_value = calculate_estimated_value(fingerprint, waste_input.quantity)
        co2_saved = calculate_co2_savings(fingerprint, waste_input.quantity)
        
        return RecommendResponse(
            fingerprint=fingerprint,
            recommendation=recommendation,
            route=route,
            estimated_value=estimated_value,
            co2_saved=co2_saved
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid input: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Recommendation failed: {str(e)}")
