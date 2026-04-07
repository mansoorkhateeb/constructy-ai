// API client for Circular Intelligence Platform

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000'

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
      throw new Error(`API Error: ${response.status} ${response.statusText}`)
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
}

// Export singleton instance
export const api = new ApiClient()

// Export class for custom instances
export { ApiClient }
