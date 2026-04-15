'use client'

// Updated for final realistic MVP - Caveat fixes applied
import { useState, useCallback } from 'react'
import { api, ClassifyRequest, ClassifyResponse, DecideRequest, DecideResponse, CreateBatchRequest, BatchRecord } from '@/lib/api'

export function useClassify() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<ClassifyResponse | null>(null)

  const classify = useCallback(async (request: ClassifyRequest) => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.classify(request)
      setData(response)
      return response
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Classification failed'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return { classify, loading, error, data }
}

export function useDecide() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<DecideResponse | null>(null)

  const decide = useCallback(async (request: DecideRequest) => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.decide(request)
      setData(response)
      return response
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Decision failed'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return { decide, loading, error, data }
}

export function useCreateBatch() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<BatchRecord | null>(null)

  const createBatch = useCallback(async (request: CreateBatchRequest) => {
    setLoading(true)
    setError(null)
    try {
      const response = await api.createBatch(request)
      setData(response)
      return response
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Batch creation failed'
      setError(message)
      throw err
    } finally {
      setLoading(false)
    }
  }, [])

  return { createBatch, loading, error, data }
}

