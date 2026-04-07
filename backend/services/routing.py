"""
Routing Service - finds optimal recycling facilities.
"""
import json
from typing import List, Optional
from pathlib import Path

from models.waste import MaterialFingerprint, RouteOption, RouteResult

_recyclers_cache: Optional[List[dict]] = None


def load_recyclers() -> List[dict]:
    """Load recyclers data from JSON file."""
    global _recyclers_cache
    if _recyclers_cache is not None:
        return _recyclers_cache
    
    data_path = Path(__file__).parent.parent / "data" / "recyclers.json"
    try:
        with open(data_path, "r") as f:
            _recyclers_cache = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        _recyclers_cache = []
    return _recyclers_cache


def _calculate_facility_score(recycler: dict, fingerprint: MaterialFingerprint, user_location: str) -> float:
    """Calculate suitability score for a facility."""
    efficiency_score = recycler.get("efficiency", 0.5) * 0.4
    
    cost = recycler.get("cost", 50)
    cost_normalized = 1 - ((cost - 20) / 60)
    cost_score = max(0, min(1, cost_normalized)) * 0.3
    
    recycler_location = recycler.get("location", "").lower()
    user_loc = user_location.lower()
    location_score = 1.0 * 0.3 if recycler_location == user_loc else 0.3 * 0.3
    
    return round(efficiency_score + cost_score + location_score, 2)


def choose_best_route(fingerprint: MaterialFingerprint, location: str) -> RouteResult:
    """Choose the best recycling route."""
    recyclers = load_recyclers()
    material_type = fingerprint.material
    
    matching = [r for r in recyclers if r.get("type") == material_type or r.get("type") == "Mixed"]
    if not matching:
        matching = recyclers
    
    scored = []
    for r in matching:
        score = _calculate_facility_score(r, fingerprint, location)
        scored.append(RouteOption(
            name=r.get("name", "Unknown"),
            type=r.get("type", "Mixed"),
            efficiency=r.get("efficiency", 0.5),
            cost=r.get("cost", 50),
            location=r.get("location", "Unknown"),
            score=score
        ))
    
    scored.sort(key=lambda x: x.score or 0, reverse=True)
    
    if not scored:
        default = RouteOption(name="No facility", type="None", efficiency=0, cost=0, location="N/A", score=0)
        return RouteResult(best_option=default, alternatives=[], comparison={"recommendation": "No facilities found"})
    
    best = scored[0]
    alts = scored[1:4]
    
    eff_rating = "Excellent" if best.efficiency >= 0.85 else "Good" if best.efficiency >= 0.75 else "Average"
    cost_rating = "Low" if best.cost <= 35 else "Medium" if best.cost <= 50 else "High"
    
    comparison = {
        "cost_rating": cost_rating,
        "efficiency_rating": eff_rating,
        "location_match": "Yes" if best.location.lower() == location.lower() else "No",
        "total_options": len(scored),
        "recommendation": f"{best.name} offers optimal balance of cost and efficiency."
    }
    
    return RouteResult(best_option=best, alternatives=alts, comparison=comparison)
