export type StoredBatchStatus = 'active' | 'archived'

export type StoredBatch = {
  batch_id: string
  created_at: string
  status: StoredBatchStatus
  payload: any
  decision?: any
  batchRecord?: any
  linked_listing_id?: string
}

const KEY = 'technotsav.batches.v1'

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

export function getStoredBatches(): StoredBatch[] {
  if (typeof window === 'undefined') return []
  const parsed = safeParse<StoredBatch[]>(window.localStorage.getItem(KEY))
  return Array.isArray(parsed) ? parsed : []
}

export function upsertStoredBatch(next: StoredBatch) {
  if (typeof window === 'undefined') return
  const prev = getStoredBatches()
  const idx = prev.findIndex((b) => b.batch_id === next.batch_id)
  const merged = idx >= 0 ? [...prev.slice(0, idx), { ...prev[idx], ...next }, ...prev.slice(idx + 1)] : [next, ...prev]
  window.localStorage.setItem(KEY, JSON.stringify(merged.slice(0, 200)))
}

export function archiveBatch(batchId: string) {
  if (typeof window === 'undefined') return
  const prev = getStoredBatches()
  const merged = prev.map((b) => (b.batch_id === batchId ? { ...b, status: 'archived' as const } : b))
  window.localStorage.setItem(KEY, JSON.stringify(merged))
}

export function linkListing(batchId: string, listingId: string) {
  if (typeof window === 'undefined') return
  const prev = getStoredBatches()
  const merged = prev.map((b) => (b.batch_id === batchId ? { ...b, linked_listing_id: listingId } : b))
  window.localStorage.setItem(KEY, JSON.stringify(merged))
}

export function getLatestListableBatch(): StoredBatch | null {
  const all = getStoredBatches()
  return (
    all.find((b) => b.status === 'active' && !b.linked_listing_id && b.payload && b.batchRecord) ?? null
  )
}
