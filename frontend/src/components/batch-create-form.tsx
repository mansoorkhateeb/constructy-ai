'use client'

import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  CheckCheck,
  Camera,
  CheckCircle2,
  ChevronRight,
  FileBadge2,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wand2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { api, type BatchRecord, type CPCBDetails, type ContractorVerificationInput, type DecideResponse, type PrimaryCategory, type TagLevel } from '@/lib/api'
import { upsertStoredBatch } from '@/lib/batch-store'
import {
  buildCpcbDefaults,
  cpcbPresets,
  karnatakaLocations,
  wasteCategoryByPrimary,
} from '@/lib/cpcb'

type BatchPayload = {
  primary_category: PrimaryCategory
  subcategory: string
  metal_presence: TagLevel
  contamination: TagLevel
  quantity_tons: number
  location: string
  compliance_mode: boolean
  cpcb_details?: CPCBDetails
  verification_details?: ContractorVerificationInput
  photo?: string | null // base64 data ONLY (back-compat)
  photo_data_url?: string | null
  photo_name?: string
  photo_hash?: string | null
}

const primaryCategories: PrimaryCategory[] = ['Concrete', 'Metal', 'Bricks-Masonry', 'Wood', 'Mixed', 'Other']
const tagLevels: TagLevel[] = ['Low', 'Medium', 'High']

const defaultSubcategories: Record<PrimaryCategory, string[]> = {
  Concrete: ['Reinforced', 'Plain', 'Crushed'],
  Metal: ['Steel', 'Aluminium', 'Copper'],
  'Bricks-Masonry': ['Clay Brick', 'Mortar Debris', 'Fly-ash Brick'],
  Wood: ['Softwood', 'Hardwood', 'Particleboard'],
  Mixed: ['General Mix', 'Sorted Mix'],
  Other: ['Unknown', 'Hazardous'],
}

function stripBase64Data(dataUrl: string) {
  const idx = dataUrl.indexOf(',')
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        'group inline-flex items-center gap-3 rounded-2xl border px-3 py-2 transition-smooth',
        checked ? 'border-primary/25 bg-primary/5' : 'border-border bg-background/50 hover:bg-muted/40'
      )}
      aria-pressed={checked}
    >
      <span
        className={cn(
          'relative h-7 w-12 rounded-full transition-smooth',
          checked ? 'bg-primary' : 'bg-muted'
        )}
      >
        <span
          className={cn(
            'absolute top-1 h-5 w-5 rounded-full bg-background shadow transition-smooth',
            checked ? 'left-6' : 'left-1'
          )}
        />
      </span>
      <span className="text-sm font-semibold">{label}</span>
    </button>
  )
}

function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

type BatchCreateResult = {
  payload: BatchPayload
  decision: DecideResponse['decision']
  nearby_buyers: DecideResponse['nearby_buyers']
  batchRecord: BatchRecord
}

const LAST_RESULT_KEY = 'technotsav.lastBatchResult.v1'

function compactSessionPayload(payload: BatchPayload | null | undefined) {
  if (!payload) return payload
  const { photo, photo_data_url, ...rest } = payload
  return { ...rest, photo: null, photo_data_url: null }
}

function setSessionJsonSafely(key: string, value: unknown) {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Prevent create/listing flows from crashing when storage quota is hit.
  }
}

function explorerTxUrl(txHash?: string) {
  const clean = (txHash ?? '').trim()
  if (!clean.startsWith('0x') || clean.length < 10) return null
  const base =
    process.env.NEXT_PUBLIC_EXPLORER_TX_BASE?.trim() || 'https://sepolia.etherscan.io/tx/'
  return `${base}${clean}`
}

export default function BatchCreateForm({
  mode = 'dashboard',
}: {
  mode?: 'dashboard' | 'standalone'
}) {
  const router = useRouter()

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1)

  const [primaryCategory, setPrimaryCategory] = useState<PrimaryCategory>('Concrete')
  const [availableSubcategories, setAvailableSubcategories] = useState<string[]>(defaultSubcategories.Concrete)
  const [subcategory, setSubcategory] = useState(defaultSubcategories.Concrete[0])

  const [metalPresence, setMetalPresence] = useState<TagLevel>('Medium')
  const [contamination, setContamination] = useState<TagLevel>('Low')

  const [quantityTons, setQuantityTons] = useState<number>(12)
  const [location, setLocation] = useState('Mysuru')

  const [complianceMode, setComplianceMode] = useState(false)
  const [presetName, setPresetName] = useState(cpcbPresets[0]?.name ?? 'Default')
  const [cpcbDetails, setCpcbDetails] = useState<CPCBDetails>(() => buildCpcbDefaults('Concrete'))
  const [showComplianceDetails, setShowComplianceDetails] = useState(true)
  const [isProTier, setIsProTier] = useState(false)
  const [verification, setVerification] = useState<ContractorVerificationInput>({
    is_pro_tier: false,
    cpcb_registration_number: '',
    gstin: '',
    mobile_number: '',
    otp_verified: false,
    anchor_audit_hash: false,
  })
  const [otpInput, setOtpInput] = useState('')
  const [otpInfo, setOtpInfo] = useState<string | null>(null)
  const [verificationError, setVerificationError] = useState<string | null>(null)

  const [suggestionNote, setSuggestionNote] = useState<string | null>(null)
  const [loadingSuggestion, setLoadingSuggestion] = useState(false)

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null)
  const [photoBase64, setPhotoBase64] = useState<string | null>(null)
  const [photoName, setPhotoName] = useState('')
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [predictionNote, setPredictionNote] = useState<string | null>(null)
  const [photoHash, setPhotoHash] = useState<string | null>(null)

  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<BatchCreateResult | null>(null)

  const canProceed = useMemo(() => {
    if (!subcategory.trim() || !location.trim() || Number(quantityTons) <= 0) return false
    if (!complianceMode) return true
    return Object.values(cpcbDetails).every((value) => String(value).trim().length > 0)
  }, [cpcbDetails, complianceMode, location, quantityTons, subcategory])

  useEffect(() => {
    setVerification((prev) => ({ ...prev, is_pro_tier: isProTier }))
  }, [isProTier])

  const applySuggestedClassification = async (category: PrimaryCategory, imageBase64?: string | null) => {
    setLoadingSuggestion(true)
    setSuggestionNote(null)
    try {
      const response = await api.classify({
        primary_category: category,
        image_base64: imageBase64 ?? undefined,
      })
      setAvailableSubcategories(response.available_subcategories)
      setSubcategory(response.suggestion.subcategory)
      setMetalPresence(response.suggestion.metal_presence)
      setContamination(response.suggestion.contamination)
      setSuggestionNote(
        `AI autofilled (${Math.round(response.suggestion.confidence * 100)}%): ${response.suggestion.reasoning}`
      )
    } catch {
      setAvailableSubcategories(defaultSubcategories[category])
      setSubcategory(defaultSubcategories[category][0])
      setSuggestionNote('Smart defaults applied (AI unavailable).')
    } finally {
      setLoadingSuggestion(false)
    }
  }

  useEffect(() => {
    setCpcbDetails(buildCpcbDefaults(primaryCategory, presetName))
    applySuggestedClassification(primaryCategory, photoBase64)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primaryCategory, presetName])

  const onSelectFile = async (file: File) => {
    const maxBytes = 8 * 1024 * 1024
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please upload an image (JPG/PNG/WEBP).')
      return
    }
    if (file.size > maxBytes) {
      setPhotoError('Image too large. Please upload under 8 MB.')
      return
    }

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => {
          const value = reader.result
          if (typeof value !== 'string') return reject(new Error('Unable to read file'))
          resolve(value)
        }
        reader.onerror = () => reject(new Error('Unable to read file'))
        reader.readAsDataURL(file)
      })

      setPhotoName(file.name)
      setPhotoDataUrl(dataUrl)
      const b64 = stripBase64Data(dataUrl)
      setPhotoBase64(b64)
      const encoded = new TextEncoder().encode(b64)
      const digest = await crypto.subtle.digest('SHA-256', encoded)
      const hashHex = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('')
      setPhotoHash(hashHex)
      setPhotoError(null)
      setPredictionNote(null)

      try {
        const predicted = await api.predictWaste(file)
        const categoryMap: Record<string, PrimaryCategory> = {
          Concrete: 'Concrete',
          Metal: 'Metal',
          'Bricks-Masonry': 'Bricks-Masonry',
          Wood: 'Wood',
          Mixed: 'Mixed',
          Other: 'Other',
        }
        const nextPrimary = categoryMap[predicted.category] ?? primaryCategory
        if (nextPrimary !== primaryCategory) {
          setPrimaryCategory(nextPrimary)
        } else {
          await applySuggestedClassification(nextPrimary, b64)
        }
        setPredictionNote(
          `${predicted.fallback_used ? 'Fallback model' : 'Image model'}: ${predicted.message} (${Math.round((predicted.confidence ?? 0) * 100)}%)` +
          (predicted.fallback_used ? ' • running in offline-safe mode' : '') +
          (predicted.tags?.length ? ` • tags: ${predicted.tags.join(', ')}` : '')
        )
      } catch {
        await applySuggestedClassification(primaryCategory, b64)
        setPredictionNote('Image prediction unavailable. Applied resilient defaults so you can continue.')
      }

    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : 'Failed to read image')
    }
  }

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    await onSelectFile(file)
  }

  const validate = () => {
    if (!subcategory.trim()) return 'Please choose a subcategory.'
    if (!location.trim()) return 'Please provide a location.'
    if (!quantityTons || quantityTons <= 0) return 'Quantity must be more than 0.'
    if (complianceMode && Object.values(cpcbDetails).some((value) => !String(value).trim())) {
      return 'Please complete all CPCB fields or disable compliance.'
    }
    if (isProTier) {
      if (!verification.mobile_number?.trim()) return 'Pro verification requires mobile number.'
      if (!verification.cpcb_registration_number?.trim()) return 'Pro verification requires CPCB registration number.'
      if (!verification.otp_verified) return 'Please verify OTP for Pro verification.'
    }
    return null
  }

  const setCpcbField = (field: keyof CPCBDetails, value: string) => {
    setCpcbDetails((prev) => ({ ...prev, [field]: value }))
  }

  const submitCreateBatch = async () => {
    const validationError = validate()
    if (validationError) {
      setFormError(validationError)
      return
    }
    setSubmitting(true)
    setFormError(null)
    try {
      const payload: BatchPayload = {
        primary_category: primaryCategory,
        subcategory: subcategory.trim(),
        metal_presence: metalPresence,
        contamination,
        quantity_tons: Number(quantityTons),
        location: location.trim(),
        compliance_mode: complianceMode,
        cpcb_details: complianceMode ? cpcbDetails : undefined,
        verification_details:
          isProTier ||
          Boolean(verification.mobile_number.trim()) ||
          Boolean(verification.cpcb_registration_number?.trim()) ||
          Boolean(verification.otp_verified) ||
          Boolean(verification.certificate_file_url)
            ? {
                ...verification,
                is_pro_tier: isProTier,
                cpcb_registration_number: verification.cpcb_registration_number?.trim() || undefined,
                gstin: verification.gstin?.trim() || undefined,
                certificate_file_name: verification.certificate_file_name || undefined,
                certificate_file_url: verification.certificate_file_url || undefined,
              }
            : undefined,
        photo: photoBase64,
        photo_data_url: photoDataUrl,
        photo_name: photoName,
        photo_hash: photoHash,
      }
      const decideRes = await api.decide({
        primary_category: payload.primary_category,
        subcategory: payload.subcategory,
        metal_presence: payload.metal_presence,
        contamination: payload.contamination,
        quantity_tons: payload.quantity_tons,
      })

      const batchRes = await api.createBatch({
        primary_category: payload.primary_category,
        subcategory: payload.subcategory,
        metal_presence: payload.metal_presence,
        contamination: payload.contamination,
        quantity_tons: payload.quantity_tons,
        location: payload.location,
        compliance_mode: payload.compliance_mode,
        cpcb_details: payload.compliance_mode ? payload.cpcb_details : undefined,
        verification_details: payload.verification_details,
        photo_hash: payload.photo_hash ?? undefined,
      })

      const next: BatchCreateResult = {
        payload: compactSessionPayload(payload) as BatchPayload,
        decision: decideRes.decision,
        nearby_buyers: decideRes.nearby_buyers ?? [],
        batchRecord: batchRes,
      }

      setResult(next)
      upsertStoredBatch({
        batch_id: batchRes.batch_id,
        created_at: new Date().toISOString(),
        status: 'active',
        payload: compactSessionPayload(payload),
        decision: decideRes.decision,
        batchRecord: batchRes,
      })
      setSessionJsonSafely(LAST_RESULT_KEY, next)
      router.push('/analysis')
    } finally {
      setSubmitting(false)
    }
  }

  const goNext = () => {
    setFormError(null)
    if (step === 1) setStep(2)
    if (step === 2) setStep(3)
    if (step === 3) setStep(4)
  }

  const goBack = () => {
    setFormError(null)
    if (step === 2) setStep(1)
    if (step === 3) setStep(2)
    if (step === 4) setStep(3)
  }

  const stepLabel = useMemo(() => {
    if (step === 1) return 'Upload'
    if (step === 2) return 'Details'
    if (step === 3) return (complianceMode || isProTier) ? 'Compliance & Verify' : 'Review'
    return 'Created'
  }, [complianceMode, isProTier, step])

  const summary = useMemo(() => {
    const lines = [
      { k: 'Material', v: primaryCategory },
      { k: 'Subcategory', v: subcategory || '—' },
      { k: 'Quantity', v: `${quantityTons.toFixed(1)} t` },
      { k: 'Location', v: location || '—' },
      { k: 'Photo', v: photoDataUrl ? 'Ready' : 'None' },
      { k: 'Compliance', v: complianceMode ? 'On' : 'Off' },
      { k: 'Tier', v: isProTier ? 'Pro' : 'Standard' },
      { k: 'Verification', v: verification.otp_verified ? 'OTP Verified' : 'Pending' },
    ]
    return lines
  }, [complianceMode, isProTier, location, photoDataUrl, primaryCategory, quantityTons, subcategory, verification.otp_verified])

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              Create batch
            </span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-semibold text-foreground">{stepLabel}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-2 font-heading">Make a batch in under a minute</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Minimal typing, better guidance, and a friendlier flow from photo to publish.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {mode === 'standalone' ? (
            <>
              <Link href="/dashboard" className="hidden sm:block">
                <Button variant="outline">Back to dashboard</Button>
              </Link>
              <ThemeToggle />
            </>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 space-y-5">
          {step === 1 ? (
            <Card className="rounded-3xl frost-card">
              <CardHeader>
                <CardTitle className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    <Wand2 className="h-5 w-5 text-primary" />
                    Start with a photo (optional)
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => applySuggestedClassification(primaryCategory, photoBase64)}
                    disabled={loadingSuggestion}
                  >
                    {loadingSuggestion ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Autofilling…
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-2" />
                        Smart defaults
                      </>
                    )}
                  </Button>
                </CardTitle>
                <CardDescription>Drop in a photo to improve subcategory prediction and reuse it for listings.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="rounded-3xl border border-dashed border-border bg-card/50 p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Material photo</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {photoName ? `Selected: ${photoName}` : 'Optional — speeds up the rest'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Camera className="h-4 w-4 mr-2" />
                        Upload
                      </Button>
                      <input ref={fileInputRef} hidden accept="image/*" type="file" onChange={handlePhotoChange} />
                      {photoDataUrl ? (
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setPhotoDataUrl(null)
                            setPhotoBase64(null)
                            setPhotoName('')
                            setPhotoError(null)
                            setSuggestionNote(null)
                            setPredictionNote(null)
                          }}
                        >
                          Remove
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  {photoDataUrl ? (
                    <img
                      src={photoDataUrl}
                      alt="Uploaded material"
                      className="mt-4 w-full max-h-72 object-cover rounded-2xl border border-border"
                    />
                  ) : (
                    <div className="mt-4 rounded-2xl bg-muted/30 border border-border p-4">
                      <p className="text-sm font-semibold">No photo yet</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        You can still create a batch — photo is just a shortcut for better autofill.
                      </p>
                    </div>
                  )}

                  {photoError ? (
                    <div className="mt-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm">
                      {photoError}
                    </div>
                  ) : null}

                  {suggestionNote ? (
                    <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
                      {suggestionNote}
                    </div>
                  ) : null}

                  {predictionNote ? (
                    <div className="mt-3 rounded-xl border border-secondary/25 bg-secondary/10 p-3 text-sm">
                      {predictionNote}
                    </div>
                  ) : null}
                </div>

                <div className="rounded-3xl border border-border bg-background/40 p-4 sm:p-5">
                  <p className="text-sm font-semibold">What are you creating?</p>
                  <p className="text-xs text-muted-foreground mt-1">Pick a category — we’ll fill the rest.</p>
                  <div className="flex flex-wrap gap-2 mt-3">
                    {primaryCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPrimaryCategory(cat)}
                        className={cn(
                          'rounded-full px-3 py-1.5 text-xs font-semibold border transition-smooth',
                          primaryCategory === cat
                            ? 'bg-primary/10 border-primary/20 text-foreground'
                            : 'bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted/60'
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {step === 2 ? (
            <Card className="rounded-3xl frost-card">
              <CardHeader>
                <CardTitle>Core details</CardTitle>
                <CardDescription>Only the fields that affect matching, pricing, and compliance.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-semibold">Primary category</label>
                    <Select value={primaryCategory} onValueChange={(v) => setPrimaryCategory(v as PrimaryCategory)}>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {primaryCategories.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-semibold">Subcategory</label>
                      <input
                        className="mt-2 w-full h-10 input-soft px-3 text-sm"
                        value={subcategory}
                        onChange={(e) => setSubcategory(e.target.value)}
                        list="subcategories"
                      placeholder="Start typing…"
                    />
                    <datalist id="subcategories">
                      {availableSubcategories.map((s) => (
                        <option key={s} value={s} />
                      ))}
                    </datalist>
                    <p className="text-xs text-muted-foreground mt-1">Change only if the suggestion is wrong.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-semibold">Metal presence</label>
                    <Select value={metalPresence} onValueChange={(v) => setMetalPresence(v as TagLevel)}>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {tagLevels.map((lvl) => (
                          <SelectItem key={lvl} value={lvl}>
                            {lvl}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-sm font-semibold">Contamination</label>
                    <Select value={contamination} onValueChange={(v) => setContamination(v as TagLevel)}>
                      <SelectTrigger className="mt-2">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {tagLevels.map((lvl) => (
                          <SelectItem key={lvl} value={lvl}>
                            {lvl}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-semibold">Quantity (tons)</label>
                    <div className="mt-2 rounded-2xl border border-border bg-background p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">0.5</span>
                        <span className="text-sm font-semibold">{quantityTons.toFixed(1)} t</span>
                        <span className="text-xs text-muted-foreground">100</span>
                      </div>
                      <input
                        type="range"
                        min={0.5}
                        max={100}
                        step={0.5}
                        value={quantityTons}
                        onChange={(e) => setQuantityTons(Number(e.target.value))}
                        className="mt-3 w-full"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-semibold">Location</label>
                    <input
                      className="mt-2 w-full h-10 input-soft px-3 text-sm"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      list="locations"
                      placeholder="e.g. Mysuru"
                    />
                    <datalist id="locations">
                      {karnatakaLocations.map((l) => (
                        <option key={l} value={l} />
                      ))}
                    </datalist>
                    <p className="text-xs text-muted-foreground mt-1">Used to match nearby buyers faster.</p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-border bg-muted/20 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-primary" />
                      Compliance mode
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Turn on only when CPCB paperwork is required. We’ll auto-fill most fields.
                    </p>
                  </div>
                  <Toggle checked={complianceMode} onChange={setComplianceMode} label={complianceMode ? 'On' : 'Off'} />
                </div>

                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-border bg-muted/20 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold flex items-center gap-2">
                      <FileBadge2 className="h-4 w-4 text-primary" />
                      Contractor tier
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Pro tier requires quick verification (CPCB Reg + OTP).
                    </p>
                  </div>
                  <Toggle checked={isProTier} onChange={setIsProTier} label={isProTier ? 'Pro' : 'Standard'} />
                </div>
              </CardContent>
            </Card>
          ) : null}

          {step === 3 ? (
            <Card className="rounded-3xl frost-card">
              <CardHeader>
                <CardTitle>{complianceMode ? 'Compliance details' : 'Review & create'}</CardTitle>
                <CardDescription>
                  {complianceMode
                    ? 'These fields are only used when compliance mode is on.'
                    : 'One last check — then we create the batch and confirm it.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {(complianceMode || isProTier) ? (
                  <>
                    <div className="rounded-2xl border border-border bg-background/40 p-4">
                      <p className="text-sm font-semibold flex items-center gap-2">
                        {verification.otp_verified ? <CheckCheck className="h-4 w-4 text-emerald-500" /> : <ShieldAlert className="h-4 w-4 text-amber-500" />}
                        Verification details
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-3">
                        <div>
                          <label className="text-sm font-semibold">CPCB Registration Number {isProTier ? '*' : ''}</label>
                          <input
                            className="mt-2 w-full h-10 input-soft px-3 text-sm"
                            value={verification.cpcb_registration_number ?? ''}
                            onChange={(e) => setVerification((prev) => ({ ...prev, cpcb_registration_number: e.target.value }))}
                            placeholder="e.g. CPCB/KA/2025/00123"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-semibold">GSTIN (optional)</label>
                          <input
                            className="mt-2 w-full h-10 input-soft px-3 text-sm"
                            value={verification.gstin ?? ''}
                            onChange={(e) => setVerification((prev) => ({ ...prev, gstin: e.target.value.toUpperCase() }))}
                            placeholder="29ABCDE1234F1Z5"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-semibold">Mobile number {isProTier ? '*' : ''}</label>
                          <input
                            className="mt-2 w-full h-10 input-soft px-3 text-sm"
                            value={verification.mobile_number}
                            onChange={(e) => setVerification((prev) => ({ ...prev, mobile_number: e.target.value, otp_verified: false }))}
                            placeholder="+919900001234"
                          />
                        </div>
                        <div>
                          <label className="text-sm font-semibold">OTP</label>
                          <div className="mt-2 flex gap-2">
                            <input
                              className="h-10 input-soft px-3 text-sm flex-1"
                              value={otpInput}
                              onChange={(e) => setOtpInput(e.target.value)}
                              placeholder="Enter OTP"
                            />
                            <Button
                              variant="outline"
                              type="button"
                              onClick={async () => {
                                setVerificationError(null)
                                const mobile = verification.mobile_number.trim()
                                if (!mobile) {
                                  setVerificationError('Enter mobile number first.')
                                  return
                                }
                                const otp = await api.sendVerificationOtp({ mobile_number: mobile })
                                setOtpInfo(`Demo OTP: ${otp.demo_otp} (expires ${new Date(otp.expires_at).toLocaleTimeString()})`)
                              }}
                            >
                              Send OTP
                            </Button>
                          </div>
                          <div className="mt-2">
                            <Button
                              size="sm"
                              type="button"
                              onClick={async () => {
                                const mobile = verification.mobile_number.trim()
                                const res = await api.verifyOtp({ mobile_number: mobile, otp: otpInput.trim() })
                                setVerification((prev) => ({ ...prev, otp_verified: res.verified }))
                                setVerificationError(res.verified ? null : res.message)
                                if (res.verified) setOtpInfo('OTP verified successfully.')
                              }}
                            >
                              Verify OTP
                            </Button>
                          </div>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="text-sm font-semibold">CPCB certificate PDF (optional)</label>
                          <input
                            type="file"
                            accept=".pdf,application/pdf"
                            className="mt-2 w-full text-sm"
                            onChange={async (e) => {
                              const file = e.target.files?.[0]
                              if (!file) return
                              const uploaded = await api.uploadCertificate(file)
                              setVerification((prev) => ({
                                ...prev,
                                certificate_file_name: uploaded.file_name,
                                certificate_file_url: uploaded.file_url,
                              }))
                              setOtpInfo(`Uploaded: ${uploaded.file_name}`)
                            }}
                          />
                        </div>
                      </div>
                      <div className="mt-3">
                        <Toggle
                          checked={Boolean(verification.anchor_audit_hash)}
                          onChange={(v) => setVerification((prev) => ({ ...prev, anchor_audit_hash: v }))}
                          label="Anchor compliance audit hash (optional)"
                        />
                      </div>
                      {otpInfo ? <p className="text-xs text-muted-foreground mt-2">{otpInfo}</p> : null}
                      {verificationError ? (
                        <div className="mt-2 rounded-xl border border-destructive/20 bg-destructive/10 p-2 text-xs">
                          {verificationError}
                        </div>
                      ) : null}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-semibold">Site preset</label>
                        <Select value={presetName} onValueChange={setPresetName}>
                          <SelectTrigger className="mt-2">
                            <SelectValue placeholder="Select" />
                          </SelectTrigger>
                          <SelectContent>
                            {cpcbPresets.map((p) => (
                              <SelectItem key={p.name} value={p.name}>
                                {p.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-end">
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => setCpcbDetails(buildCpcbDefaults(primaryCategory, presetName))}
                        >
                          Autofill CPCB
                        </Button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowComplianceDetails((v) => !v)}
                      className="text-sm font-semibold text-primary"
                    >
                      {showComplianceDetails ? 'Hide CPCB fields' : 'Show CPCB fields'}
                    </button>

                    {showComplianceDetails ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {(
                          [
                            ['occupier_name', 'Occupier name'],
                            ['occupier_address', 'Occupier address'],
                            ['authorization_number', 'Authorization number'],
                            ['waste_category', 'Waste category'],
                            ['manifest_number', 'Manifest number'],
                            ['dispatch_date', 'Dispatch date'],
                            ['transporter_name', 'Transporter name'],
                            ['transporter_vehicle_number', 'Vehicle number'],
                            ['transporter_contact', 'Transporter contact'],
                            ['receiver_facility_name', 'Receiver facility'],
                            ['receiver_facility_address', 'Receiver address'],
                          ] as Array<[keyof CPCBDetails, string]>
                        ).map(([key, label]) => {
                          const isDate = key === 'dispatch_date'
                          const isWide = key === 'receiver_facility_address'
                          return (
                            <div key={String(key)} className={isWide ? 'sm:col-span-2' : ''}>
                              <label className="text-sm font-semibold">{label}</label>
                              <input
                                type={isDate ? 'date' : 'text'}
                                className="mt-2 w-full h-10 input-soft px-3 text-sm"
                                value={String(cpcbDetails[key] ?? '')}
                                placeholder={key === 'waste_category' ? wasteCategoryByPrimary[primaryCategory] : undefined}
                                onChange={(e) => setCpcbField(key, e.target.value)}
                              />
                            </div>
                          )
                        })}
                      </div>
                    ) : null}
                  </>
                ) : (
                  <div className="rounded-2xl border border-border bg-muted/20 p-4">
                    <p className="text-sm font-semibold">You’re good to go</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      We’ll create the batch, compute the decision, and show a confirmation screen.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}

          {step === 4 ? (
            <Card className="rounded-3xl frost-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  Batch created
                </CardTitle>
                <CardDescription>
                  Saved locally and recorded with a blockchain reference (when available).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                    {result ? (
                      <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-2xl border border-border bg-background/40 p-4">
                        <p className="text-xs text-muted-foreground">Batch ID</p>
                        <p className="text-sm font-semibold mt-1 break-all">{result.batchRecord.batch_id}</p>
                      </div>
                      <div className="rounded-2xl border border-border bg-background/40 p-4">
                        <p className="text-xs text-muted-foreground">Decision</p>
                        <p className="text-sm font-semibold mt-1">{result.decision.action}</p>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{result.decision.reasoning}</p>
                      </div>
                    </div>

                    {result.batchRecord.blockchain_hash ? (
                      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                        <p className="text-sm font-semibold flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-primary" />
                          Blockchain confirmation
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 break-all">
                          Hash: {result.batchRecord.blockchain_hash}
                        </p>
                        {explorerTxUrl(result.batchRecord.blockchain_hash) ? (
                          <a
                            href={explorerTxUrl(result.batchRecord.blockchain_hash) as string}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex mt-2 text-sm font-semibold text-primary hover:underline"
                          >
                            View on Etherscan
                            <ArrowRight className="h-4 w-4 ml-1" />
                          </a>
                        ) : (
                          <p className="text-xs text-muted-foreground mt-2">
                            Explorer link unavailable for this reference.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-border bg-muted/20 p-4">
                        <p className="text-sm font-semibold">Blockchain confirmation</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          No chain reference returned for this batch.
                        </p>
                      </div>
                    )}

                    <div className="rounded-2xl border border-border bg-background/40 p-4">
                      <p className="text-xs text-muted-foreground">Verification status</p>
                      <p className="text-sm font-semibold mt-1 capitalize">{result.batchRecord.verification_status ?? 'pending'}</p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <Button
                        className="w-full sm:flex-1"
                        onClick={() => {
                          if (!result) return
                          const photo_url =
                            result.payload.photo_data_url ??
                            (result.payload.photo ? `data:image/jpeg;base64,${result.payload.photo}` : undefined)
                          const draft = {
                            batchRecord: result.batchRecord,
                            payload: result.payload,
                            decision: result.decision,
                            dpp_enabled: Boolean(result.batchRecord?.compliance_mode),
                            marketplace_enabled: true,
                            photo_url,
                            photo_name: result.payload.photo_name,
                          }
                          setSessionJsonSafely('marketplaceDraft', draft)
                          window.location.href = '/marketplace/new'
                        }}
                      >
                        Prepare listing
                        <ArrowRight className="h-4 w-4 ml-2" />
                      </Button>
                      <Link href="/dashboard" className="flex-1">
                        <Button variant="outline" className="w-full">
                          Back to dashboard
                        </Button>
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl border border-border bg-muted/20 p-4 text-sm text-muted-foreground">
                    Missing result context. Please create a batch again.
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24 space-y-4">
            <Card className="rounded-3xl frost-card">
              <CardHeader className="pb-3">
                <CardTitle>At a glance</CardTitle>
                <CardDescription>Keep moving — edit only what matters.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm space-y-1">
                  {summary.map((row) => (
                    <div key={row.k} className="flex items-center justify-between gap-3">
                      <span className="text-muted-foreground">{row.k}</span>
                      <span className="font-semibold truncate max-w-[60%]" title={String(row.v)}>
                        {row.v}
                      </span>
                    </div>
                  ))}
                </div>

                {formError ? (
                  <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm">
                    {formError}
                  </div>
                ) : null}

                <div className="flex items-center gap-2 pt-2">
                  {step > 1 && step < 4 ? (
                    <Button variant="outline" className="flex-1" onClick={goBack} disabled={submitting}>
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back
                    </Button>
                  ) : null}

                  {step === 1 || step === 2 ? (
                    <Button className="flex-1" onClick={goNext} disabled={submitting}>
                      Continue
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  ) : null}

                  {step === 3 ? (
                    <Button className="flex-1" disabled={!canProceed || submitting} onClick={submitCreateBatch}>
                      {submitting ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Creating…
                        </>
                      ) : (
                        <>
                          Create batch
                          <ArrowRight className="h-4 w-4 ml-2" />
                        </>
                      )}
                    </Button>
                  ) : null}

                  {step === 4 ? (
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setResult(null)
                        setStep(1)
                      }}
                    >
                      Create another
                      <ChevronRight className="h-4 w-4 ml-2" />
                    </Button>
                  ) : null}
                </div>

                <div className="text-xs text-muted-foreground pt-1">
                  Tip: the photo + category is usually enough. Everything else is optional refinement.
                </div>
              </CardContent>
            </Card>

            {step < 4 ? (
              <div className="rounded-3xl border border-border bg-muted/20 p-4">
                <p className="text-sm font-semibold">Fewer clicks by design</p>
                <p className="text-xs text-muted-foreground mt-1">
                  This flow keeps the “why” visible and hides details until they’re needed.
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
