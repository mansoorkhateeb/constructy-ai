"""Recyclers Route - retrieve recycler information."""
from typing import Optional
from fastapi import APIRouter, Query
from services.routing import load_recyclers

router = APIRouter(prefix="/recyclers", tags=["Recyclers"])


@router.get("", summary="List all recyclers")
async def get_recyclers(
    material_type: Optional[str] = Query(None, description="Filter by material type"),
    location: Optional[str] = Query(None, description="Filter by location"),
    min_efficiency: Optional[float] = Query(None, ge=0, le=1, description="Minimum efficiency")
) -> dict:
    """Get list of recycling facilities with optional filters."""
    recyclers = load_recyclers()
    filtered = recyclers
    
    if material_type:
        filtered = [r for r in filtered if r.get("type", "").lower() == material_type.lower()]
    if location:
        filtered = [r for r in filtered if location.lower() in r.get("location", "").lower()]
    if min_efficiency is not None:
        filtered = [r for r in filtered if r.get("efficiency", 0) >= min_efficiency]
    
    return {"count": len(filtered), "recyclers": filtered}


@router.get("/stats", summary="Get recycler statistics")
async def get_recycler_stats() -> dict:
    """Get aggregated statistics about recyclers."""
    recyclers = load_recyclers()
    if not recyclers:
        return {"total_count": 0, "by_type": {}, "avg_efficiency": 0, "avg_cost": 0, "locations": []}
    
    type_counts = {}
    for r in recyclers:
        rtype = r.get("type", "Unknown")
        type_counts[rtype] = type_counts.get(rtype, 0) + 1
    
    efficiencies = [r.get("efficiency", 0) for r in recyclers]
    costs = [r.get("cost", 0) for r in recyclers]
    locations = list(set(r.get("location", "Unknown") for r in recyclers))
    
    return {
        "total_count": len(recyclers),
        "by_type": type_counts,
        "avg_efficiency": round(sum(efficiencies) / len(efficiencies), 2),
        "avg_cost": round(sum(costs) / len(costs), 2),
        "locations": sorted(locations),
        "highest_efficiency": max(efficiencies),
        "lowest_cost": min(costs)
    }
