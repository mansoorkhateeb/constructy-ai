"""
Bootstrap script - Creates ALL project files and directories.
Run: python bootstrap.py
"""
import os
import json

BASE = os.path.dirname(os.path.abspath(__file__))

# Create directories
for d in ['models', 'routes', 'services', 'data']:
    os.makedirs(os.path.join(BASE, d), exist_ok=True)

# recyclers.json
recyclers_data = [
  {"id": 1, "name": "GreenCycle Concrete Solutions", "type": "Concrete", "efficiency": 0.85, "cost": 45, "location": "Mumbai", "capacity_tons_per_day": 500, "certifications": ["ISO 14001", "Green Business Certified"]},
  {"id": 2, "name": "SteelReclaim Industries", "type": "Steel", "efficiency": 0.92, "cost": 30, "location": "Delhi", "capacity_tons_per_day": 300, "certifications": ["ISO 9001", "Metal Recycling Excellence"]},
  {"id": 3, "name": "WoodWorks Recycling", "type": "Wood", "efficiency": 0.78, "cost": 55, "location": "Bangalore", "capacity_tons_per_day": 200, "certifications": ["FSC Certified", "Sustainable Wood Processing"]},
  {"id": 4, "name": "BrickMaster Crushers", "type": "Brick", "efficiency": 0.80, "cost": 40, "location": "Chennai", "capacity_tons_per_day": 350, "certifications": ["ISO 14001"]},
  {"id": 5, "name": "EcoSteel Mumbai", "type": "Steel", "efficiency": 0.88, "cost": 35, "location": "Mumbai", "capacity_tons_per_day": 250, "certifications": ["ISO 9001"]},
  {"id": 6, "name": "ConcreteCrush Delhi", "type": "Concrete", "efficiency": 0.82, "cost": 50, "location": "Delhi", "capacity_tons_per_day": 400, "certifications": ["Green Business Certified"]},
  {"id": 7, "name": "Universal Recyclers", "type": "Mixed", "efficiency": 0.75, "cost": 60, "location": "Hyderabad", "capacity_tons_per_day": 600, "certifications": ["ISO 14001", "Multi-Material Processing"]},
  {"id": 8, "name": "TimberTech Recovery", "type": "Wood", "efficiency": 0.83, "cost": 48, "location": "Pune", "capacity_tons_per_day": 180, "certifications": ["FSC Certified"]},
  {"id": 9, "name": "MetalMax Industries", "type": "Steel", "efficiency": 0.95, "cost": 25, "location": "Jamshedpur", "capacity_tons_per_day": 450, "certifications": ["ISO 9001", "ISO 14001", "Metal Recycling Excellence"]},
  {"id": 10, "name": "EcoBrick Solutions", "type": "Brick", "efficiency": 0.77, "cost": 42, "location": "Ahmedabad", "capacity_tons_per_day": 280, "certifications": ["ISO 14001"]}
]
with open(os.path.join(BASE, 'data', 'recyclers.json'), 'w') as f:
    json.dump(recyclers_data, f, indent=2)

# models/__init__.py
with open(os.path.join(BASE, 'models', '__init__.py'), 'w') as f:
    f.write('''# Models package
from .waste import WasteInput, MaterialFingerprint, Recommendation, RouteOption, RouteResult, AnalyzeResponse, RecommendResponse

__all__ = [
    "WasteInput", "MaterialFingerprint", "Recommendation", "RouteOption",
    "RouteResult", "AnalyzeResponse", "RecommendResponse"
]
''')

# models/waste.py
with open(os.path.join(BASE, 'models', 'waste.py'), 'w') as f:
    f.write('''"""
Pydantic models for waste management system.
"""
from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum


class WasteType(str, Enum):
    CONCRETE = "Concrete"
    STEEL = "Steel"
    WOOD = "Wood"
    BRICK = "Brick"


class Condition(str, Enum):
    GOOD = "Good"
    MIXED = "Mixed"
    POOR = "Poor"


class ContaminationLevel(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class PotentialLevel(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


class WasteInput(BaseModel):
    """Input model for waste material analysis."""
    type: WasteType = Field(..., description="Type of waste material")
    quantity: float = Field(..., gt=0, description="Quantity in tons")
    condition: Condition = Field(..., description="Current condition of material")
    location: str = Field(..., min_length=1, description="Location of the waste")

    class Config:
        json_schema_extra = {
            "example": {"type": "Concrete", "quantity": 50.5, "condition": "Good", "location": "Mumbai"}
        }


class MaterialFingerprint(BaseModel):
    """Material fingerprint from waste analysis."""
    material: str = Field(..., description="Material type")
    purity: float = Field(..., ge=0, le=1, description="Purity score (0-1)")
    contamination: ContaminationLevel = Field(..., description="Contamination level")
    reuse_potential: PotentialLevel = Field(..., description="Potential for reuse")


class Recommendation(BaseModel):
    """Decision engine recommendation."""
    action: str = Field(..., description="Recommended action")
    reason: str = Field(..., description="Explanation for the recommendation")


class RouteOption(BaseModel):
    """A potential recycling facility option."""
    name: str
    type: str
    efficiency: float
    cost: float
    location: str
    score: Optional[float] = Field(None, description="Calculated suitability score")


class RouteResult(BaseModel):
    """Routing recommendation with best and alternative options."""
    best_option: RouteOption
    alternatives: List[RouteOption]
    comparison: dict = Field(..., description="Cost vs efficiency analysis")


class AnalyzeResponse(BaseModel):
    """Response model for /analyze endpoint."""
    fingerprint: MaterialFingerprint
    input_summary: dict


class RecommendResponse(BaseModel):
    """Complete response model for /recommend endpoint."""
    fingerprint: MaterialFingerprint
    recommendation: Recommendation
    route: RouteResult
    estimated_value: float = Field(..., description="Estimated recovery value in INR")
    co2_saved: str = Field(..., description="Estimated CO2 savings percentage")


class RecyclerInfo(BaseModel):
    """Recycler facility information."""
    id: int
    name: str
    type: str
    efficiency: float
    cost: float
    location: str
    capacity_tons_per_day: int
    certifications: List[str]
''')

# services/__init__.py
with open(os.path.join(BASE, 'services', '__init__.py'), 'w') as f:
    f.write('''# Services package
from .fingerprint import generate_fingerprint
from .decision import get_recommendation, calculate_estimated_value, calculate_co2_savings
from .routing import choose_best_route, load_recyclers

__all__ = [
    "generate_fingerprint", "get_recommendation", "calculate_estimated_value",
    "calculate_co2_savings", "choose_best_route", "load_recyclers"
]
''')

# services/fingerprint.py
with open(os.path.join(BASE, 'services', 'fingerprint.py'), 'w') as f:
    f.write('''"""
Material Fingerprint Generation Service.
"""
from models.waste import (
    WasteInput, MaterialFingerprint, ContaminationLevel, 
    PotentialLevel, Condition, WasteType
)

# Purity baseline scores
MATERIAL_PURITY_BASE = {
    WasteType.STEEL: 0.85,
    WasteType.CONCRETE: 0.70,
    WasteType.WOOD: 0.65,
    WasteType.BRICK: 0.60,
}

CONDITION_MODIFIER = {
    Condition.GOOD: 0.15,
    Condition.MIXED: 0.0,
    Condition.POOR: -0.20,
}


def _calculate_purity(waste_type: WasteType, condition: Condition) -> float:
    """Calculate material purity based on type and condition."""
    base_purity = MATERIAL_PURITY_BASE.get(waste_type, 0.5)
    modifier = CONDITION_MODIFIER.get(condition, 0.0)
    return max(0.0, min(1.0, base_purity + modifier))


def _assess_contamination(purity: float, condition: Condition) -> ContaminationLevel:
    """Assess contamination level."""
    if condition == Condition.POOR:
        return ContaminationLevel.HIGH if purity < 0.5 else ContaminationLevel.MEDIUM
    if purity >= 0.75:
        return ContaminationLevel.LOW
    elif purity >= 0.50:
        return ContaminationLevel.MEDIUM
    return ContaminationLevel.HIGH


def _assess_reuse_potential(
    waste_type: WasteType, purity: float, contamination: ContaminationLevel
) -> PotentialLevel:
    """Assess reuse potential."""
    if contamination == ContaminationLevel.HIGH:
        return PotentialLevel.LOW
    
    if waste_type == WasteType.STEEL:
        return PotentialLevel.HIGH if purity >= 0.7 else PotentialLevel.MEDIUM
    
    if waste_type == WasteType.CONCRETE:
        if purity >= 0.75 and contamination == ContaminationLevel.LOW:
            return PotentialLevel.HIGH
        return PotentialLevel.MEDIUM if purity >= 0.55 else PotentialLevel.LOW
    
    if waste_type == WasteType.WOOD:
        if purity >= 0.75:
            return PotentialLevel.HIGH
        return PotentialLevel.MEDIUM if purity >= 0.50 else PotentialLevel.LOW
    
    if waste_type == WasteType.BRICK:
        return PotentialLevel.MEDIUM if purity >= 0.70 else PotentialLevel.LOW
    
    return PotentialLevel.LOW


def generate_fingerprint(waste_input: WasteInput) -> MaterialFingerprint:
    """Generate a material fingerprint from waste input."""
    purity = _calculate_purity(waste_input.type, waste_input.condition)
    contamination = _assess_contamination(purity, waste_input.condition)
    reuse_potential = _assess_reuse_potential(waste_input.type, purity, contamination)
    
    return MaterialFingerprint(
        material=waste_input.type.value,
        purity=round(purity, 2),
        contamination=contamination,
        reuse_potential=reuse_potential
    )
''')

# services/decision.py
with open(os.path.join(BASE, 'services', 'decision.py'), 'w') as f:
    f.write('''"""
Decision Engine Service.
"""
from models.waste import MaterialFingerprint, Recommendation, ContaminationLevel, PotentialLevel

MATERIAL_BASE_VALUE = {"Steel": 25000, "Concrete": 800, "Wood": 3000, "Brick": 500}
CO2_SAVINGS_BASE = {"Steel": 70, "Concrete": 25, "Wood": 40, "Brick": 20}


def get_recommendation(fingerprint: MaterialFingerprint) -> Recommendation:
    """Generate handling recommendation based on material fingerprint."""
    material = fingerprint.material
    purity = fingerprint.purity
    contamination = fingerprint.contamination
    reuse_potential = fingerprint.reuse_potential
    
    # High contamination requires disposal
    if contamination == ContaminationLevel.HIGH:
        return Recommendation(
            action="Dispose safely",
            reason=f"High contamination level detected. Material requires proper disposal."
        )
    
    # Steel is always recyclable
    if material == "Steel":
        if purity >= 0.8:
            return Recommendation(
                action="Recycle (Premium)",
                reason=f"High-purity steel ({purity:.0%}) is highly valuable for premium recycling."
            )
        return Recommendation(
            action="Recycle",
            reason=f"Steel is infinitely recyclable. Current purity ({purity:.0%}) allows standard recycling."
        )
    
    # Concrete with high purity -> reuse as aggregate
    if material == "Concrete":
        if purity >= 0.75 and contamination == ContaminationLevel.LOW:
            return Recommendation(
                action="Reuse as aggregate",
                reason=f"High purity concrete ({purity:.0%}) with low contamination is ideal for aggregate reuse."
            )
        elif purity >= 0.55:
            return Recommendation(
                action="Recycle (Downcycle)",
                reason=f"Medium purity ({purity:.0%}) concrete can be downcycled into road base material."
            )
        return Recommendation(action="Dispose", reason=f"Low purity concrete ({purity:.0%}) not suitable for recycling.")
    
    # Wood handling
    if material == "Wood":
        if reuse_potential == PotentialLevel.HIGH:
            return Recommendation(
                action="Reuse directly",
                reason=f"Good condition wood with high purity ({purity:.0%}) can be reused directly."
            )
        elif reuse_potential == PotentialLevel.MEDIUM:
            return Recommendation(
                action="Recycle (Chipboard/Mulch)",
                reason=f"Medium quality wood ({purity:.0%}) can be processed into chipboard or mulch."
            )
        return Recommendation(action="Energy recovery", reason="Low quality wood suited for biomass energy recovery.")
    
    # Brick handling
    if material == "Brick":
        if reuse_potential in [PotentialLevel.HIGH, PotentialLevel.MEDIUM]:
            return Recommendation(
                action="Crush and reuse",
                reason=f"Brick with purity {purity:.0%} can be crushed for landscaping or drainage."
            )
        return Recommendation(action="Dispose (Fill material)", reason="Low quality brick can be used as fill material.")
    
    return Recommendation(action="Assess manually", reason="Material requires manual assessment.")


def calculate_estimated_value(fingerprint: MaterialFingerprint, quantity: float) -> float:
    """Calculate estimated recovery value."""
    base_value = MATERIAL_BASE_VALUE.get(fingerprint.material, 500)
    purity_multiplier = 0.5 + (fingerprint.purity * 0.5)
    
    penalty = {ContaminationLevel.LOW: 1.0, ContaminationLevel.MEDIUM: 0.7, ContaminationLevel.HIGH: 0.3}
    contamination_penalty = penalty.get(fingerprint.contamination, 0.5)
    
    return round(base_value * quantity * purity_multiplier * contamination_penalty, 2)


def calculate_co2_savings(fingerprint: MaterialFingerprint, quantity: float) -> str:
    """Calculate estimated CO2 savings."""
    base_savings = CO2_SAVINGS_BASE.get(fingerprint.material, 15)
    
    multiplier = {PotentialLevel.HIGH: 1.2, PotentialLevel.MEDIUM: 1.0, PotentialLevel.LOW: 0.6}
    potential_mult = multiplier.get(fingerprint.reuse_potential, 1.0)
    
    if fingerprint.contamination == ContaminationLevel.HIGH:
        potential_mult *= 0.5
    
    final_savings = min(95, base_savings * potential_mult)
    return f"{final_savings:.0f}%"
''')

# services/routing.py
with open(os.path.join(BASE, 'services', 'routing.py'), 'w') as f:
    f.write('''"""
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
''')

# routes/__init__.py
with open(os.path.join(BASE, 'routes', '__init__.py'), 'w') as f:
    f.write('''# Routes package
from .analyze import router as analyze_router
from .recommendation import router as recommendation_router
from .recyclers import router as recyclers_router

__all__ = ["analyze_router", "recommendation_router", "recyclers_router"]
''')

# routes/analyze.py
with open(os.path.join(BASE, 'routes', 'analyze.py'), 'w') as f:
    f.write('''"""Analyze Route - endpoint for waste analysis."""
from fastapi import APIRouter, HTTPException
from models.waste import WasteInput, AnalyzeResponse
from services.fingerprint import generate_fingerprint

router = APIRouter(prefix="/analyze", tags=["Analysis"])


@router.post("", response_model=AnalyzeResponse, summary="Analyze waste material")
async def analyze_waste(waste_input: WasteInput) -> AnalyzeResponse:
    """Analyze construction waste and generate material fingerprint."""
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
''')

# routes/recommendation.py
with open(os.path.join(BASE, 'routes', 'recommendation.py'), 'w') as f:
    f.write('''"""Recommendation Route - complete waste handling recommendations."""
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
''')

# routes/recyclers.py
with open(os.path.join(BASE, 'routes', 'recyclers.py'), 'w') as f:
    f.write('''"""Recyclers Route - retrieve recycler information."""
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
''')

print("\\n✅ All files created successfully!")
print("\\nProject structure:")
print("backend/")
print("├── main.py")
print("├── requirements.txt")
print("├── bootstrap.py (this file)")
print("├── data/")
print("│   └── recyclers.json")
print("├── models/")
print("│   ├── __init__.py")
print("│   └── waste.py")
print("├── routes/")
print("│   ├── __init__.py")
print("│   ├── analyze.py")
print("│   ├── recommendation.py")
print("│   └── recyclers.py")
print("└── services/")
print("    ├── __init__.py")
print("    ├── fingerprint.py")
print("    ├── decision.py")
print("    └── routing.py")
print("\\nNext steps:")
print("1. pip install -r requirements.txt")
print("2. uvicorn main:app --reload")
print("3. Open http://127.0.0.1:8000/docs for API documentation")
