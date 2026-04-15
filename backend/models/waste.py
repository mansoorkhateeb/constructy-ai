"""
Pydantic models for waste management system.
Updated for final realistic MVP - Caveat fixes applied
"""
from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum


# ============ PRIMARY CATEGORIES ============
class PrimaryCategory(str, Enum):
    CONCRETE = "Concrete"
    BRICKS_MASONRY = "Bricks-Masonry"
    WOOD = "Wood"
    MIXED = "Mixed"
    OTHER = "Other"


# ============ SUBCATEGORIES BY PRIMARY ============
SUBCATEGORIES = {
    "Concrete": ["Plain", "Reinforced", "Crushed"],
    "Bricks-Masonry": ["Clay Brick", "Fly-ash Brick", "Mortar Debris"],
    "Wood": ["Softwood", "Hardwood", "Particleboard"],
    "Mixed": ["General Mix", "Sorted Mix"],
    "Other": ["Unknown", "Hazardous"],
}


# ============ TAGS ============
class TagLevel(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"


# ============ LEGACY ENUMS (kept for backwards compatibility) ============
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


# ============ NEW BATCH FLOW MODELS ============
class AISuggestion(BaseModel):
    """AI suggestion for material classification."""
    subcategory: str = Field(..., description="Suggested subcategory")
    metal_presence: TagLevel = Field(default=TagLevel.LOW)
    contamination: TagLevel = Field(default=TagLevel.LOW)
    confidence: float = Field(..., ge=0, le=1, description="AI confidence score")
    reasoning: str = Field(..., description="Brief explanation of the suggestion")


class ClassifyRequest(BaseModel):
    """Request for POST /classify endpoint."""
    primary_category: PrimaryCategory
    image_base64: Optional[str] = Field(None, description="Optional base64 image")


class ClassifyResponse(BaseModel):
    """Response from POST /classify endpoint."""
    suggestion: AISuggestion
    available_subcategories: List[str]


class DecideRequest(BaseModel):
    """Request for POST /decide endpoint."""
    primary_category: PrimaryCategory
    subcategory: str
    metal_presence: TagLevel
    contamination: TagLevel
    quantity_tons: float = Field(..., gt=0)


class DecisionResult(BaseModel):
    """Decision engine result."""
    action: str = Field(..., description="Reuse/Recycle/Dispose")
    reasoning: str = Field(..., description="Detailed explanation")
    economic_value_inr: float = Field(..., ge=0, description="Value in INR")
    co2_savings_kg: float = Field(..., ge=0)


class DecideResponse(BaseModel):
    """Response from POST /decide endpoint."""
    decision: DecisionResult
    nearby_buyers: List[dict] = Field(default_factory=list)


class CreateBatchRequest(BaseModel):
    """Request for POST /create-batch endpoint."""
    primary_category: PrimaryCategory
    subcategory: str
    metal_presence: TagLevel
    contamination: TagLevel
    quantity_tons: float
    location: str = Field(default="Mysuru")
    compliance_mode: bool = Field(default=False)


class BatchRecord(BaseModel):
    """Created batch record."""
    batch_id: str
    qr_data: str
    decision: DecisionResult
    compliance_mode: bool
    blockchain_hash: Optional[str] = None


class MarketplaceCreateRequest(BaseModel):
    """Create a marketplace listing from a batch."""
    batch_id: str
    title: str = Field(..., min_length=3, max_length=120)
    description: str = Field(..., min_length=10, max_length=1000)
    primary_category: PrimaryCategory
    subcategory: str
    quantity_tons: float = Field(..., gt=0)
    location: str = Field(..., min_length=2)
    seller_name: str = Field(..., min_length=2, max_length=120)
    seller_phone: str = Field(..., min_length=8, max_length=20)
    asking_price_inr: Optional[float] = Field(None, ge=0)
    suggested_price_inr: float = Field(..., ge=0)
    compliance_mode: bool = False
    dpp_enabled: bool = False
    blockchain_hash: Optional[str] = None
    photo_url: Optional[str] = None


class MarketplaceListing(BaseModel):
    """A public marketplace listing."""
    listing_id: str
    batch_id: str
    title: str
    description: str
    primary_category: PrimaryCategory
    subcategory: str
    quantity_tons: float
    location: str
    seller_name: str
    seller_phone: str
    asking_price_inr: float
    suggested_price_inr: float
    compliance_mode: bool
    dpp_enabled: bool
    blockchain_hash: Optional[str] = None
    photo_url: Optional[str] = None
    is_boosted: bool = False
    boost_expires_at: Optional[str] = None
    boost_fee_inr: Optional[float] = None
    status: str = "active"
    created_at: str


class MarketplaceListResponse(BaseModel):
    """Listing collection response."""
    count: int
    listings: List[MarketplaceListing]


class MarketplaceInquiryRequest(BaseModel):
    """Buyer inquiry on a listing."""
    buyer_name: str = Field(..., min_length=2, max_length=120)
    buyer_phone: str = Field(..., min_length=8, max_length=20)
    message: str = Field(..., min_length=3, max_length=500)


class MarketplaceInquiryResponse(BaseModel):
    """Inquiry response."""
    listing_id: str
    status: str
    contact_phone: str
    inquiry_id: str
    created_at: str


class MarketplaceInquiry(BaseModel):
    """Stored inquiry row."""
    inquiry_id: str
    listing_id: str
    buyer_name: str
    buyer_phone: str
    message: str
    created_at: str


class MarketplaceInquiryListResponse(BaseModel):
    """Inquiry list response."""
    count: int
    inquiries: List[MarketplaceInquiry]


class ListingStatusResponse(BaseModel):
    """Listing status response."""
    listing_id: str
    status: str


class ListingBoostRequest(BaseModel):
    """Boost listing request (mock ads)."""
    days: int = Field(default=7, ge=1, le=30)
    fee_inr: float = Field(default=499, ge=0)
    plan: str = Field(default="starter")


class ListingBoostResponse(BaseModel):
    """Boost listing response."""
    listing_id: str
    status: str
    is_boosted: bool
    boost_expires_at: str
    boost_fee_inr: float
    plan: str


class DPPRegisterRequest(BaseModel):
    """Mock DPP register payload."""
    batch_id: str
    listing_id: Optional[str] = None
    material_category: str
    quantity_tons: float
    location: str
    owner: str
    blockchain_hash: Optional[str] = None


class DPPRecord(BaseModel):
    """Mock DPP record response."""
    dpp_id: str
    batch_id: str
    listing_id: Optional[str] = None
    material_category: str
    quantity_tons: float
    location: str
    owner: str
    blockchain_hash: Optional[str] = None
    chain_tx_hash: Optional[str] = None
    chain_block_hash: Optional[str] = None
    chain_storage_ref: Optional[str] = None
    chain_verified: bool = False
    verification_status: str
    created_at: str


class DPPVerifyResponse(BaseModel):
    """DPP verification response."""
    dpp_id: str
    found: bool
    chain_valid: bool
    tx_hash: Optional[str] = None
    block_hash: Optional[str] = None
    block_index: Optional[int] = None
    timestamp: Optional[str] = None
    storage_ref: Optional[str] = None
    verified: bool = False


# ============ LEGACY MODELS (kept for backwards compatibility) ============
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


class BlockchainProof(BaseModel):
    """Blockchain proof for a recorded waste transaction."""
    tx_hash: str
    block_hash: str
    previous_hash: str
    block_index: int
    timestamp: str
    status: str = Field(..., description="Transaction status on the chain")
    verification_passed: bool
    storage_ref: Optional[str] = Field(None, description="Decentralized log reference (CID-like)")


class RecommendResponse(BaseModel):
    """Complete response model for /recommend endpoint."""
    fingerprint: MaterialFingerprint
    recommendation: Recommendation
    route: RouteResult
    estimated_value: float = Field(..., description="Estimated recovery value in INR")
    co2_saved: str = Field(..., description="Estimated CO2 savings percentage")
    blockchain: BlockchainProof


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
