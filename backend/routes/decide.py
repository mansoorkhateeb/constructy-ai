"""
POST /decide endpoint - Decision engine with rule-based logic.
Updated for final realistic MVP - Caveat fixes applied

Takes category + subcategory + tags → returns recommendation + economic value.
"""

from fastapi import APIRouter, HTTPException
from models.waste import DecideRequest, DecideResponse, DecisionResult
from services.decision_engine import get_decision
from services.buyers import list_buyers

router = APIRouter(prefix="/decide", tags=["Decision"])

# Hardcoded nearby buyers in Karnataka (for carousel)
NEARBY_BUYERS_KARNATAKA = [
    {
        "id": 1,
        "name": "Mysuru Aggregate Works",
        "phone": "+91-821-4453210",
        "price_per_ton": 600,
        "material_accepted": "Concrete, Recycled Aggregate",
        "distance_km": 12,
    },
    {
        "id": 2,
        "name": "Karnataka Construction Materials",
        "phone": "+91-821-6654321",
        "price_per_ton": 650,
        "material_accepted": "Concrete, Bricks, Mixed",
        "distance_km": 28,
    },
    {
        "id": 3,
        "name": "Green Earth Recyclers (Bengaluru)",
        "phone": "+91-80-12345678",
        "price_per_ton": 700,
        "material_accepted": "All CDW Materials",
        "distance_km": 145,
    },
]


@router.post("", response_model=DecideResponse, summary="Get waste handling decision")
async def decide_handling(request: DecideRequest) -> DecideResponse:
    """
    Get a decision (Reuse/Recycle/Dispose) based on material properties.

    Takes confirmed category, subcategory, tags, and quantity.
    Returns decision with economic value (Karnataka pricing).
    """
    try:
        # Get decision from rule-based engine
        decision = get_decision(
            primary_category=request.primary_category,
            subcategory=request.subcategory,
            metal_presence=request.metal_presence,
            contamination=request.contamination,
            quantity_tons=request.quantity_tons,
        )

        # Filter nearby buyers by quantity and material type
        nearby_buyers = _filter_buyers(request.primary_category.value, request.quantity_tons)

        return DecideResponse(
            decision=decision,
            nearby_buyers=nearby_buyers,
        )

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Decision failed: {str(e)}")


def _filter_buyers(primary_category: str, quantity_tons: float) -> list:
    """Filter buyers based on material type and quantity."""
    filtered = []
    registered = list_buyers()
    for buyer in registered:
        accepted = buyer.material_accepted.lower()
        if any(cat.lower() in accepted for cat in [primary_category, "cdw", "all"]):
            filtered.append(
                {
                    "id": buyer.id,
                    "name": buyer.name,
                    "phone": buyer.phone,
                    "price_per_ton": buyer.price_per_ton,
                    "material_accepted": buyer.material_accepted,
                    "distance_km": 0,
                }
            )
    if filtered:
        return filtered
    for buyer in NEARBY_BUYERS_KARNATAKA:
        # Simple filter: if material is mentioned in accepted list
        if any(
            cat.lower() in buyer["material_accepted"].lower()
            for cat in [primary_category, "CDW", "All"]
        ):
            filtered.append(buyer)
    return filtered
