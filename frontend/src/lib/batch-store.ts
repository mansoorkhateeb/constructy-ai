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
const MAX_BATCHES = 200

function isQuotaError(error: unknown): boolean {
  const e = error as any
  const name = String(e?.name ?? '')
  const code = Number(e?.code ?? 0)
  const message = String(e?.message ?? '')
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    code === 22 ||
    code === 1014 ||
    /quota|exceeded|storage/i.test(message)
  )
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

function compactPayload(payload: any) {
  if (!payload || typeof payload !== 'object') return payload
  const {
    primary_category,
    subcategory,
    metal_presence,
    contamination,
    quantity_tons,
    location,
    compliance_mode,
    cpcb_details,
    verification_details,
    photo_name,
    photo_hash,
  } = payload
  return {
    primary_category,
    subcategory,
    metal_presence,
    contamination,
    quantity_tons,
    location,
    compliance_mode,
    cpcb_details,
    verification_details,
    photo_name,
    photo_hash,
  }
}

function compactDecision(decision: any) {
  if (!decision || typeof decision !== 'object') return decision
  const { action, reasoning, economic_value_inr, co2_savings_kg } = decision
  return { action, reasoning, economic_value_inr, co2_savings_kg }
}

function compactBatchRecord(batchRecord: any) {
  if (!batchRecord || typeof batchRecord !== 'object') return batchRecord
  const {
    batch_id,
    compliance_mode,
    blockchain_hash,
    verification_status,
    dpp_id,
    qr_data,
    photo_hash,
    cpcb_details,
  } = batchRecord
  return {
    batch_id,
    compliance_mode,
    blockchain_hash,
    verification_status,
    dpp_id,
    qr_data,
    photo_hash,
    cpcb_details,
  }
}

function normalizeBatch(input: StoredBatch): StoredBatch {
  return {
    batch_id: String(input?.batch_id ?? ''),
    created_at: String(input?.created_at ?? new Date().toISOString()),
    status: input?.status === 'archived' ? 'archived' : 'active',
    payload: compactPayload(input?.payload),
    decision: compactDecision(input?.decision),
    batchRecord: compactBatchRecord(input?.batchRecord),
    linked_listing_id: input?.linked_listing_id ? String(input.linked_listing_id) : undefined,
  }
}

function persistBatches(next: StoredBatch[]) {
  const normalized = next
    .map(normalizeBatch)
    .filter((b) => b.batch_id)
    .slice(0, MAX_BATCHES)

  for (let limit = normalized.length; limit >= 0; limit -= 10) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(normalized.slice(0, limit)))
      return
    } catch (error) {
      const quotaExceeded = isQuotaError(error)
      if (!quotaExceeded) throw error
      if (limit === 0) {
        window.localStorage.removeItem(KEY)
        return
      }
    }
  }
}

export function getStoredBatches(): StoredBatch[] {
  if (typeof window === 'undefined') return []
  const parsed = safeParse<StoredBatch[]>(window.localStorage.getItem(KEY))
  return Array.isArray(parsed) ? parsed.map(normalizeBatch).filter((b) => b.batch_id) : []
}

export function upsertStoredBatch(next: StoredBatch) {
  if (typeof window === 'undefined') return
  try {
    const prev = getStoredBatches().map(normalizeBatch)
    const compactNext = normalizeBatch(next)
    const idx = prev.findIndex((b) => b.batch_id === next.batch_id)
    const merged =
      idx >= 0
        ? [...prev.slice(0, idx), { ...prev[idx], ...compactNext }, ...prev.slice(idx + 1)]
        : [compactNext, ...prev]
    persistBatches(merged)
  } catch (error) {
    if (!isQuotaError(error)) throw error
    // Last-resort recovery: keep only latest batch instead of crashing create flow.
    try {
      const compactNext = normalizeBatch(next)
      window.localStorage.removeItem(KEY)
      window.localStorage.setItem(KEY, JSON.stringify([compactNext]))
    } catch {
      // ignore to keep UI responsive even if browser storage is unavailable
    }
  }
}

export function archiveBatch(batchId: string) {
  if (typeof window === 'undefined') return
  const prev = getStoredBatches().map(normalizeBatch)
  const merged = prev.map((b) => (b.batch_id === batchId ? { ...b, status: 'archived' as const } : b))
  persistBatches(merged)
}

export function linkListing(batchId: string, listingId: string) {
  if (typeof window === 'undefined') return
  const prev = getStoredBatches().map(normalizeBatch)
  const merged = prev.map((b) => (b.batch_id === batchId ? { ...b, linked_listing_id: listingId } : b))
  persistBatches(merged)
}

export function getLatestListableBatch(): StoredBatch | null {
  const all = getStoredBatches()
  return (
    all.find((b) => b.status === 'active' && !b.linked_listing_id && b.payload && b.batchRecord) ?? null
  )
}
