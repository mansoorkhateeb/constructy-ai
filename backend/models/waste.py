"""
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
