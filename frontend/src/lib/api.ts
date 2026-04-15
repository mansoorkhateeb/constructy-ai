// API client for Technotsav CDW Platform
// Updated for final realistic MVP - Caveat fixes applied

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000'

// ========== NEW TYPES (Final MVP) ==========

export type PrimaryCategory = 'Concrete' | 'Metal' | 'Bricks-Masonry' | 'Wood' | 'Mixed' | 'Other'
export type TagLevel = 'Low' | 'Medium' | 'High'
export type VerificationStatus = 'verified' | 'pending' | 'rejected'

export interface AISuggestion {
  subcategory: string
  metal_presence: TagLevel
  contamination: TagLevel
  confidence: number // 0-1
  reasoning: string
}

export interface ClassifyRequest {
  primary_category: PrimaryCategory
  image_base64?: string
}

export interface ClassifyResponse {
  suggestion: AISuggestion
  available_subcategories: string[]
}

export interface DecideRequest {
  primary_category: PrimaryCategory
  subcategory: string
  metal_presence: TagLevel
  contamination: TagLevel
  quantity_tons: number
}

export interface DecisionResult {
  action: string // Reuse/Recycle/Dispose
  reasoning: string
  economic_value_inr: number
  co2_savings_kg: number
}

export interface NearbyBuyer {
  id: number
  name: string
  phone: string
  price_per_ton: number
  material_accepted: string
  distance_km: number
}

export interface DecideResponse {
  decision: DecisionResult
  nearby_buyers: NearbyBuyer[]
}

export interface CreateBatchRequest {
  primary_category: PrimaryCategory
  subcategory: string
  metal_presence: TagLevel
  contamination: TagLevel
  quantity_tons: number
  location?: string
  compliance_mode?: boolean
  cpcb_details?: CPCBDetails
  verification_details?: ContractorVerificationInput
  photo_hash?: string
}

export interface BatchRecord {
  batch_id: string
  qr_data: string
  decision: DecisionResult
  compliance_mode: boolean
  blockchain_hash?: string
  cpcb_details?: CPCBDetails
  dpp_id?: string
  dpp_verification_status?: string
  dpp_verify_url?: string
  dpp_error?: string
  verification_status?: VerificationStatus
  verification_details?: ContractorVerificationRecord
  photo_hash?: string
}

export interface CPCBDetails {
  occupier_name: string
  occupier_address: string
  authorization_number: string
  waste_category: string
  manifest_number: string
  dispatch_date: string
  transporter_name: string
  transporter_vehicle_number: string
  transporter_contact: string
  receiver_facility_name: string
  receiver_facility_address: string
}

export interface ContractorVerificationInput {
  is_pro_tier: boolean
  cpcb_registration_number?: string
  gstin?: string
  mobile_number: string
  otp_verified: boolean
  certificate_file_name?: string
  certificate_file_url?: string
  anchor_audit_hash?: boolean
}

export interface ContractorVerificationRecord extends ContractorVerificationInput {
  status: VerificationStatus
  verified_at?: string
  rejection_reason?: string
}

export interface MarketplaceCreateRequest {
  batch_id: string
  title: string
  description: string
  primary_category: PrimaryCategory
  subcategory: string
  quantity_tons: number
  location: string
  seller_name: string
  seller_phone: string
  asking_price_inr?: number
  suggested_price_inr: number
  compliance_mode?: boolean
  dpp_enabled?: boolean
  blockchain_hash?: string
  photo_url?: string
  verification_status?: VerificationStatus
}

export interface MarketplaceListing {
  listing_id: string
  batch_id: string
  title: string
  description: string
  primary_category: PrimaryCategory
  subcategory: string
  quantity_tons: number
  location: string
  seller_name: string
  seller_phone: string
  asking_price_inr: number
  suggested_price_inr: number
  compliance_mode: boolean
  dpp_enabled: boolean
  blockchain_hash?: string
  photo_url?: string
  is_boosted: boolean
  boost_expires_at?: string
  boost_fee_inr?: number
  status: string
  created_at: string
  verification_status: VerificationStatus
}

export interface MarketplaceListResponse {
  count: number
  listings: MarketplaceListing[]
}

export interface MarketplaceInquiryRequest {
  buyer_name: string
  buyer_phone: string
  message: string
}

export interface MarketplaceInquiryResponse {
  listing_id: string
  status: string
  contact_phone: string
  inquiry_id: string
  created_at: string
  response_message?: string
}

export interface MarketplaceInquiry {
  inquiry_id: string
  listing_id: string
  buyer_name: string
  buyer_phone: string
  message: string
  created_at: string
  response_status?: string
  response_contact_phone?: string
  response_message?: string
}

export interface MarketplaceInquiryListResponse {
  count: number
  inquiries: MarketplaceInquiry[]
}

export interface BuyerRegisterRequest {
  name: string
  phone: string
  location: string
  material_accepted: string
  price_per_ton: number
}

export interface BuyerProfile {
  id: number
  name: string
  phone: string
  location: string
  material_accepted: string
  price_per_ton: number
  created_at: string
}

export interface BuyerListResponse {
  count: number
  buyers: BuyerProfile[]
}

export interface ListingStatusResponse {
  listing_id: string
  status: string
}

export interface ListingBoostRequest {
  days?: number
  fee_inr?: number
  plan?: string
}

export interface ListingBoostResponse {
  listing_id: string
  status: string
  is_boosted: boolean
  boost_expires_at: string
  boost_fee_inr: number
  plan: string
}

export interface DPPRegisterRequest {
  batch_id: string
  listing_id?: string
  material_category: string
  quantity_tons: number
  location: string
  owner: string
  blockchain_hash?: string
}

export interface DPPRecord {
  dpp_id: string
  batch_id: string
  listing_id?: string
  material_category: string
  quantity_tons: number
  location: string
  owner: string
  blockchain_hash?: string
  network?: string
  contract_address?: string
  chain_id?: number
  chain_tx_hash?: string
  chain_block_hash?: string
  chain_block_number?: number
  chain_storage_ref?: string
  chain_verified: boolean
  verification_status: string
  listing_linked_at?: string
  listing_link_tx_hash?: string
  created_at: string
}

export interface DPPVerifyResponse {
  dpp_id: string
  found: boolean
  chain_valid: boolean
  tx_hash?: string
  block_hash?: string
  block_index?: number
  timestamp?: string
  storage_ref?: string
  verification_status: string
  network?: string
  contract_address?: string
  chain_id?: number
  batch_id?: string
  listing_id?: string
  block_number?: number
  explorer_url?: string
  config_ready?: boolean
  missing_fields?: string[]
  error?: string
  verified: boolean
}

export interface DPPVerifyQrRequest {
  qr_data: string
}

export interface DPPLinkListingRequest {
  dpp_id: string
  listing_id: string
}

export interface DPPLinkListingResponse {
  dpp_id: string
  listing_id: string
  verification_status: string
  chain_tx_hash?: string
  linked: boolean
}

export interface PredictResponse {
  status: string
  category: string
  tags: string[]
  confidence: number
  message: string
  fallback_used?: boolean
  model_reachable?: boolean
  model_api_base_url?: string
}

export interface OtpSendRequest {
  mobile_number: string
  purpose?: string
}

export interface OtpSendResponse {
  mobile_number: string
  otp_sent: boolean
  demo_otp: string
  expires_at: string
}

export interface OtpVerifyRequest {
  mobile_number: string
  otp: string
}

export interface OtpVerifyResponse {
  mobile_number: string
  verified: boolean
  message: string
}

export interface CertificateUploadResponse {
  file_name: string
  file_url: string
}

export interface CPCBManifestGenerateRequest {
  batch_id: string
  notes?: string
}

export interface CPCBManifestResponse {
  manifest_id: string
  batch_id: string
  generated_at: string
  pdf_file_name: string
  pdf_url: string
  cpcb_json: Record<string, any>
}

export interface CPCBManifestListResponse {
  count: number
  manifests: CPCBManifestResponse[]
}

export interface AuditTrailEntry {
  batch_id: string
  action: string
  timestamp: string
  actor: string
  details: Record<string, any>
  chain_tx_hash?: string
}

export interface AuditTrailResponse {
  batch_id: string
  count: number
  history: AuditTrailEntry[]
}

export interface AuditStakeholderDemoRequest {
  batch_id: string
  transporter_name?: string
  processor_name?: string
  transporter_vehicle_number?: string
  processor_facility?: string
  actor?: string
}

// ========== LEGACY TYPES (backwards compatibility) ==========

// Types matching API schema
export type WasteType = 'Concrete' | 'Steel' | 'Wood' | 'Brick'
export type Condition = 'Good' | 'Mixed' | 'Poor'
export type ContaminationLevel = 'Low' | 'Medium' | 'High'
export type PotentialLevel = 'Low' | 'Medium' | 'High'

export interface WasteInput {
  type: WasteType
  quantity: number
  condition: Condition
  location: string
}

export interface MaterialFingerprint {
  material: string
  purity: number // 0-1
  contamination: ContaminationLevel
  reuse_potential: PotentialLevel
}

export interface Recommendation {
  action: string
  reason: string
}

export interface RouteOption {
  name: string
  type: string
  efficiency: number
  cost: number
  location: string
  score?: number
}

export interface RouteResult {
  best_option: RouteOption
  alternatives: RouteOption[]
  comparison: Record<string, any>
}

export interface AnalyzeResponse {
  fingerprint: MaterialFingerprint
  input_summary: Record<string, any>
}

export interface RecommendResponse {
  fingerprint: MaterialFingerprint
  recommendation: Recommendation
  route: RouteResult
  estimated_value: number
  co2_saved: string
  blockchain: BlockchainProof
}

export interface BlockchainProof {
  tx_hash: string
  block_hash: string
  previous_hash: string
  block_index: number
  timestamp: string
  status: string
  verification_passed: boolean
  storage_ref?: string
}

export interface RecyclerFacility {
  id: number
  name: string
  type: string
  distance: string
  efficiency: number
  rating: number
  reviews: number
  acceptedMaterials: string[]
  processingTime: string
  contact: string
  recommended: boolean
  priceRange: string
  certifications: string[]
}

export interface HealthResponse {
  status: string
  timestamp: string
  version: string
}

// API Client
class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })

    if (!response.ok) {
      const text = await response.text()
      throw new Error(`API Error: ${response.status} ${response.statusText}${text ? ` - ${text}` : ''}`)
    }

    return response.json()
  }

  private async upload<T>(endpoint: string, formData: FormData): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`
    const response = await fetch(url, {
      method: 'POST',
      body: formData,
    })
    if (!response.ok) {
      const text = await response.text()
      throw new Error(`API Error: ${response.status} ${response.statusText}${text ? ` - ${text}` : ''}`)
    }
    return response.json()
  }

  // Health check
  async healthCheck(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/health')
  }

  // Analyze material - generate fingerprint
  async analyze(data: WasteInput): Promise<AnalyzeResponse> {
    return this.request<AnalyzeResponse>('/analyze', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Get full recommendation with routing
  async recommend(data: WasteInput): Promise<RecommendResponse> {
    return this.request<RecommendResponse>('/recommend', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Get list of recycling facilities
  async getRecyclers(params?: {
    material_type?: string
    location?: string
    min_efficiency?: number
  }): Promise<RecyclerFacility[]> {
    const searchParams = new URLSearchParams()
    if (params?.material_type) searchParams.append('material_type', params.material_type)
    if (params?.location) searchParams.append('location', params.location)
    if (params?.min_efficiency) searchParams.append('min_efficiency', params.min_efficiency.toString())

    const query = searchParams.toString()
    const endpoint = query ? `/recyclers?${query}` : '/recyclers'
    
    return this.request<RecyclerFacility[]>(endpoint)
  }

  // ========== NEW ENDPOINTS (Final MVP) ==========

  // Get AI suggestion for subcategory
  async classify(data: ClassifyRequest): Promise<ClassifyResponse> {
    return this.request<ClassifyResponse>('/classify', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async predictWaste(file: File): Promise<PredictResponse> {
    const form = new FormData()
    form.append('file', file)
    return this.upload<PredictResponse>('/predict', form)
  }

  // Get decision with economic value
  async decide(data: DecideRequest): Promise<DecideResponse> {
    return this.request<DecideResponse>('/decide', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  // Create batch record with QR
  async createBatch(data: CreateBatchRequest): Promise<BatchRecord> {
    return this.request<BatchRecord>('/create-batch', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async createMarketplaceListing(data: MarketplaceCreateRequest): Promise<MarketplaceListing> {
    return this.request<MarketplaceListing>('/marketplace/listings', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getMarketplaceListings(params?: {
    category?: string
    location?: string
    include_inactive?: boolean
    seller_phone?: string
  }): Promise<MarketplaceListResponse> {
    const searchParams = new URLSearchParams()
    if (params?.category) searchParams.append('category', params.category)
    if (params?.location) searchParams.append('location', params.location)
    if (params?.include_inactive) searchParams.append('include_inactive', 'true')
    if (params?.seller_phone) searchParams.append('seller_phone', params.seller_phone)
    const query = searchParams.toString()
    const endpoint = query ? `/marketplace/listings?${query}` : '/marketplace/listings'
    return this.request<MarketplaceListResponse>(endpoint)
  }

  async getMarketplaceListing(listingId: string): Promise<MarketplaceListing> {
    return this.request<MarketplaceListing>(`/marketplace/listings/${listingId}`)
  }

  async createMarketplaceInquiry(
    listingId: string,
    data: MarketplaceInquiryRequest
  ): Promise<MarketplaceInquiryResponse> {
    return this.request<MarketplaceInquiryResponse>(`/marketplace/listings/${listingId}/inquiry`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getMarketplaceInquiries(params?: { listing_id?: string; seller_phone?: string; buyer_phone?: string }): Promise<MarketplaceInquiryListResponse> {
    const searchParams = new URLSearchParams()
    if (params?.listing_id) searchParams.append('listing_id', params.listing_id)
    if (params?.seller_phone) searchParams.append('seller_phone', params.seller_phone)
    if (params?.buyer_phone) searchParams.append('buyer_phone', params.buyer_phone)
    const query = searchParams.toString()
    const endpoint = query ? `/marketplace/inquiries?${query}` : '/marketplace/inquiries'
    return this.request<MarketplaceInquiryListResponse>(endpoint)
  }

  async registerBuyer(data: BuyerRegisterRequest): Promise<BuyerProfile> {
    return this.request<BuyerProfile>('/buyers/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getBuyers(params?: { location?: string }): Promise<BuyerListResponse> {
    const searchParams = new URLSearchParams()
    if (params?.location) searchParams.append('location', params.location)
    const query = searchParams.toString()
    const endpoint = query ? `/buyers?${query}` : '/buyers'
    return this.request<BuyerListResponse>(endpoint)
  }

  async markMarketplaceListingSold(listingId: string): Promise<ListingStatusResponse> {
    return this.request<ListingStatusResponse>(`/marketplace/listings/${listingId}/mark-sold`, {
      method: 'POST',
    })
  }

  async boostMarketplaceListing(listingId: string, data: ListingBoostRequest): Promise<ListingBoostResponse> {
    return this.request<ListingBoostResponse>(`/marketplace/listings/${listingId}/boost`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async registerDpp(data: DPPRegisterRequest): Promise<DPPRecord> {
    return this.request<DPPRecord>('/dpp/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getDppByBatch(batchId: string): Promise<DPPRecord> {
    return this.request<DPPRecord>(`/dpp/batch/${batchId}`)
  }

  async verifyDpp(dppId: string): Promise<DPPVerifyResponse> {
    return this.request<DPPVerifyResponse>(`/dpp/verify/${dppId}`)
  }

  async verifyDppByQr(data: DPPVerifyQrRequest): Promise<DPPVerifyResponse> {
    return this.request<DPPVerifyResponse>('/dpp/verify-qr', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async linkDppListing(data: DPPLinkListingRequest): Promise<DPPLinkListingResponse> {
    return this.request<DPPLinkListingResponse>('/dpp/link-listing', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async sendVerificationOtp(data: OtpSendRequest): Promise<OtpSendResponse> {
    const candidates = ['/cpcb/send-otp', '/cpcb/otp/send', '/send-otp', '/otp/send']
    let lastError: unknown = null
    for (const endpoint of candidates) {
      try {
        return await this.request<OtpSendResponse>(endpoint, {
          method: 'POST',
          body: JSON.stringify(data),
        })
      } catch (e) {
        lastError = e
      }
    }
    throw (lastError instanceof Error ? lastError : new Error('Failed to send OTP'))
  }

  async verifyOtp(data: OtpVerifyRequest): Promise<OtpVerifyResponse> {
    const candidates = ['/cpcb/verify-otp', '/cpcb/otp/verify', '/verify-otp', '/otp/verify']
    let lastError: unknown = null
    for (const endpoint of candidates) {
      try {
        return await this.request<OtpVerifyResponse>(endpoint, {
          method: 'POST',
          body: JSON.stringify(data),
        })
      } catch (e) {
        lastError = e
      }
    }
    throw (lastError instanceof Error ? lastError : new Error('Failed to verify OTP'))
  }

  async uploadCertificate(file: File): Promise<CertificateUploadResponse> {
    const form = new FormData()
    form.append('file', file)
    return this.upload<CertificateUploadResponse>('/cpcb/upload-certificate', form)
  }

  async generateCpcbManifest(data: CPCBManifestGenerateRequest): Promise<CPCBManifestResponse> {
    return this.request<CPCBManifestResponse>('/cpcb/generate-manifest', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async getCpcbManifests(): Promise<CPCBManifestListResponse> {
    return this.request<CPCBManifestListResponse>('/cpcb/manifests')
  }

  getCpcbManifestDownloadUrl(fileName: string): string {
    return `${this.baseUrl}/cpcb/manifests/${encodeURIComponent(fileName)}`
  }

  async getAuditTrail(batchId: string): Promise<AuditTrailResponse> {
    return this.request<AuditTrailResponse>(`/cpcb/audit-trail/${batchId}`)
  }

  getAuditTrailExportUrl(batchId: string): string {
    return `${this.baseUrl}/cpcb/audit-trail/${encodeURIComponent(batchId)}/export-pdf`
  }

  async addAuditDemoTransport(data: AuditStakeholderDemoRequest): Promise<AuditTrailResponse> {
    return this.request<AuditTrailResponse>('/audit-trail/demo-transport', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async addAuditDemoProcessing(data: AuditStakeholderDemoRequest): Promise<AuditTrailResponse> {
    return this.request<AuditTrailResponse>('/audit-trail/demo-processing', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }
}

// Export singleton instance
export const api = new ApiClient()

// Export class for custom instances
export { ApiClient }
