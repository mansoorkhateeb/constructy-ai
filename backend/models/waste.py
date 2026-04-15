"""
Pydantic models for waste management system.
Updated for final realistic MVP - Caveat fixes applied
"""
from pydantic import BaseModel, Field, model_validator, field_validator
from typing import List, Optional, Dict, Any
from enum import Enum
import re


# ============ PRIMARY CATEGORIES ============
class PrimaryCategory(str, Enum):
    CONCRETE = "Concrete"
    METAL = "Metal"
    BRICKS_MASONRY = "Bricks-Masonry"
    WOOD = "Wood"
    MIXED = "Mixed"
    OTHER = "Other"


# ============ SUBCATEGORIES BY PRIMARY ============
SUBCATEGORIES = {
    "Concrete": ["Plain", "Reinforced", "Crushed"],
    "Metal": ["Steel", "Aluminium", "Copper"],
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


class VerificationStatus(str, Enum):
    VERIFIED = "verified"
    PENDING = "pending"
    REJECTED = "rejected"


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
    cpcb_details: Optional["CPCBDetails"] = None
    verification_details: Optional["ContractorVerificationInput"] = None
    photo_hash: Optional[str] = None

    @model_validator(mode="after")
    def validate_cpcb_details(self):
        if self.compliance_mode and self.cpcb_details is None:
            raise ValueError("cpcb_details are required when compliance_mode is enabled")
        return self


class CPCBDetails(BaseModel):
    """CPCB compliance fields for manifest/export-ready payload."""
    occupier_name: str = Field(..., min_length=2)
    occupier_address: str = Field(..., min_length=5)
    authorization_number: str = Field(..., min_length=3)
    waste_category: str = Field(..., min_length=2)
    manifest_number: str = Field(..., min_length=2)
    dispatch_date: str = Field(..., min_length=8, description="YYYY-MM-DD")
    transporter_name: str = Field(..., min_length=2)
    transporter_vehicle_number: str = Field(..., min_length=3)
    transporter_contact: str = Field(..., min_length=8, max_length=20)
    receiver_facility_name: str = Field(..., min_length=2)
    receiver_facility_address: str = Field(..., min_length=5)


class ContractorVerificationInput(BaseModel):
    is_pro_tier: bool = Field(default=False)
    cpcb_registration_number: Optional[str] = None
    gstin: Optional[str] = None
    mobile_number: str = Field(..., min_length=10, max_length=16)
    otp_verified: bool = Field(default=False)
    certificate_file_name: Optional[str] = None
    certificate_file_url: Optional[str] = None
    anchor_audit_hash: bool = Field(default=False)

    @field_validator("mobile_number")
    @classmethod
    def validate_mobile_number(cls, value: str) -> str:
        if not re.fullmatch(r"^\+?[0-9]{10,15}$", value.strip()):
            raise ValueError("Mobile number must be 10-15 digits (optional + prefix)")
        return value.strip()

    @field_validator("cpcb_registration_number")
    @classmethod
    def validate_cpcb_registration_number(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return value
        cleaned = value.strip()
        if not re.fullmatch(r"^[A-Za-z0-9\-\/]{6,32}$", cleaned):
            raise ValueError("CPCB Registration Number format is invalid")
        return cleaned

    @field_validator("gstin")
    @classmethod
    def validate_gstin(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        cleaned = value.strip().upper()
        if not re.fullmatch(r"^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{1}Z[A-Z0-9]{1}$", cleaned):
            raise ValueError("GSTIN format is invalid")
        return cleaned

    @model_validator(mode="after")
    def validate_pro_requirements(self):
        if self.is_pro_tier:
            if not self.cpcb_registration_number:
                raise ValueError("CPCB Registration Number is required for Pro tier")
            if not self.otp_verified:
                raise ValueError("OTP verification is required for Pro tier")
        return self


class ContractorVerificationRecord(ContractorVerificationInput):
    status: VerificationStatus = VerificationStatus.PENDING
    verified_at: Optional[str] = None
    rejection_reason: Optional[str] = None


class BatchRecord(BaseModel):
    """Created batch record."""
    batch_id: str
    qr_data: str
    decision: DecisionResult
    compliance_mode: bool
    blockchain_hash: Optional[str] = None
    cpcb_details: Optional[CPCBDetails] = None
    dpp_id: Optional[str] = None
    dpp_verification_status: Optional[str] = None
    dpp_verify_url: Optional[str] = None
    dpp_error: Optional[str] = None
    verification_status: VerificationStatus = VerificationStatus.PENDING
    verification_details: Optional[ContractorVerificationRecord] = None
    photo_hash: Optional[str] = None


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
    verification_status: Optional[VerificationStatus] = None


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
    verification_status: VerificationStatus = VerificationStatus.PENDING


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
    response_message: Optional[str] = None


class MarketplaceInquiry(BaseModel):
    """Stored inquiry row."""
    inquiry_id: str
    listing_id: str
    buyer_name: str
    buyer_phone: str
    message: str
    created_at: str
    response_status: Optional[str] = None
    response_contact_phone: Optional[str] = None
    response_message: Optional[str] = None


class MarketplaceInquiryListResponse(BaseModel):
    """Inquiry list response."""
    count: int
    inquiries: List[MarketplaceInquiry]


class BuyerRegisterRequest(BaseModel):
    """Register or update a buyer profile."""
    name: str = Field(..., min_length=2, max_length=120)
    phone: str = Field(..., min_length=8, max_length=20)
    location: str = Field(..., min_length=2, max_length=120)
    material_accepted: str = Field(default="All CDW", min_length=2, max_length=200)
    price_per_ton: float = Field(default=0, ge=0)


class BuyerProfile(BaseModel):
    """Registered buyer profile."""
    id: int
    name: str
    phone: str
    location: str
    material_accepted: str
    price_per_ton: float
    created_at: str


class BuyerListResponse(BaseModel):
    """Buyer registry list response."""
    count: int
    buyers: List[BuyerProfile]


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
    network: Optional[str] = None
    contract_address: Optional[str] = None
    chain_id: Optional[int] = None
    chain_tx_hash: Optional[str] = None
    chain_block_hash: Optional[str] = None
    chain_block_number: Optional[int] = None
    chain_storage_ref: Optional[str] = None
    chain_verified: bool = False
    verification_status: str
    chain_error: Optional[str] = None
    listing_linked_at: Optional[str] = None
    listing_link_tx_hash: Optional[str] = None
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
    verification_status: str = "pending"
    network: Optional[str] = None
    contract_address: Optional[str] = None
    chain_id: Optional[int] = None
    batch_id: Optional[str] = None
    listing_id: Optional[str] = None
    block_number: Optional[int] = None
    explorer_url: Optional[str] = None
    config_ready: Optional[bool] = None
    missing_fields: Optional[List[str]] = None
    error: Optional[str] = None
    verified: bool = False


class DPPVerifyQrRequest(BaseModel):
    """Verify request from scanned/pasted QR payload."""
    qr_data: str = Field(..., min_length=1)


class DPPLinkListingRequest(BaseModel):
    """Link an existing DPP to marketplace listing."""
    dpp_id: str
    listing_id: str


class DPPLinkListingResponse(BaseModel):
    """DPP listing link response."""
    dpp_id: str
    listing_id: str
    verification_status: str
    chain_tx_hash: Optional[str] = None
    linked: bool = True


class OtpSendRequest(BaseModel):
    mobile_number: str
    purpose: str = "batch_verification"


class OtpSendResponse(BaseModel):
    mobile_number: str
    otp_sent: bool
    demo_otp: str
    expires_at: str


class OtpVerifyRequest(BaseModel):
    mobile_number: str
    otp: str = Field(..., min_length=4, max_length=8)


class OtpVerifyResponse(BaseModel):
    mobile_number: str
    verified: bool
    message: str


class CertificateUploadResponse(BaseModel):
    file_name: str
    file_url: str


class CPCBManifestGenerateRequest(BaseModel):
    batch_id: str = Field(..., min_length=3)
    notes: Optional[str] = Field(default=None, max_length=1000)


class CPCBManifestJSON(BaseModel):
    schema_version: str = "cpcb-cdw-2025.v1"
    generated_at: str
    generated_by: str = "Constructy AI"
    batch: Dict[str, Any]
    contractor: Dict[str, Any]
    decision: Dict[str, Any]
    compliance: Dict[str, Any]
    notes: Optional[str] = None


class CPCBManifestResponse(BaseModel):
    manifest_id: str
    batch_id: str
    generated_at: str
    pdf_file_name: str
    pdf_url: str
    cpcb_json: CPCBManifestJSON


class CPCBManifestListResponse(BaseModel):
    count: int
    manifests: List[CPCBManifestResponse]


class AuditTrailEntry(BaseModel):
    batch_id: str
    action: str
    timestamp: str
    actor: str = "system"
    details: Dict[str, Any] = Field(default_factory=dict)
    chain_tx_hash: Optional[str] = None


class AuditTrailResponse(BaseModel):
    batch_id: str
    count: int
    history: List[AuditTrailEntry]


class AuditStakeholderDemoRequest(BaseModel):
    batch_id: str = Field(..., min_length=3)
    transporter_name: str = Field(default="Demo Transport Co.")
    processor_name: str = Field(default="Demo Recycling Processor")
    transporter_vehicle_number: Optional[str] = Field(default="KA-09-TR-1234")
    processor_facility: Optional[str] = Field(default="Mysuru CDW Processing Yard")
    actor: str = Field(default="demo-admin")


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
