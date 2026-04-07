'use client'

import { useState, useCallback } from 'react'
import { 
  api, 
  AnalyzeRequest, 
  AnalyzeResponse, 
  RecommendResponse,
  RecyclerFacility,
  MaterialFingerprint
} from '@/lib/api'

// Hook for analyzing waste material
export function useAnalyze() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<AnalyzeResponse | null>(null)

  const analyze = useCallback(async (request: AnalyzeRequest) => {
    setLoading(true)
    setError(null)
    
    try {
      const response = await api.analyze(request)
      setData(response)
      return response
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Analysis failed'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const reset = useCallback(() => {
    setData(null)
    setError(null)
  }, [])

  return { analyze, loading, error, data, reset }
}

// Hook for getting recommendations
export function useRecommend() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<RecommendResponse | null>(null)

  const recommend = useCallback(async (fingerprint: MaterialFingerprint, location?: { lat: number; lng: number }) => {
    setLoading(true)
    setError(null)
    
    try {
      const response = await api.recommend({ fingerprint, location })
      setData(response)
      return response
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Recommendation failed'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  const reset = useCallback(() => {
    setData(null)
    setError(null)
  }, [])

  return { recommend, loading, error, data, reset }
}

// Hook for fetching recyclers
export function useRecyclers() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<RecyclerFacility[]>([])

  const fetchRecyclers = useCallback(async (params?: {
    material?: string
    sortBy?: string
    limit?: number
  }) => {
    setLoading(true)
    setError(null)
    
    try {
      const response = await api.getRecyclers(params)
      setData(response)
      return response
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch recyclers'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return { fetchRecyclers, loading, error, data }
}

// Hook for health check
export function useHealthCheck() {
  const [status, setStatus] = useState<'checking' | 'online' | 'offline'>('checking')

  const check = useCallback(async () => {
    setStatus('checking')
    try {
      await api.healthCheck()
      setStatus('online')
      return true
    } catch {
      setStatus('offline')
      return false
    }
  }, [])

  return { check, status }
}
