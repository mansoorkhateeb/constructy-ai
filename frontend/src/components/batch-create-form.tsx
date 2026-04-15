'use client'

import { ChangeEvent, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Camera, Loader2, Sparkles } from 'lucide-react'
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
import { api, type CPCBDetails, type PrimaryCategory, type TagLevel } from '@/lib/api'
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
  photo?: string | null // base64 data ONLY (back-compat)
  photo_data_url?: string | null
  photo_name?: string
}

const primaryCategories: PrimaryCategory[] = ['Concrete', 'Bricks-Masonry', 'Wood', 'Mixed', 'Other']
const tagLevels: TagLevel[] = ['Low', 'Medium', 'High']

const defaultSubcategories: Record<PrimaryCategory, string[]> = {
  Concrete: ['Reinforced', 'Plain', 'Crushed'],
  'Bricks-Masonry': ['Clay Brick', 'Mortar Debris', 'Fly-ash Brick'],
  Wood: ['Softwood', 'Hardwood', 'Particleboard'],
  Mixed: ['General Mix', 'Sorted Mix'],
  Other: ['Unknown', 'Hazardous'],
}

function stripBase64Data(dataUrl: string) {
  const idx = dataUrl.indexOf(',')
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={
        'relative h-7 w-12 rounded-full transition-smooth ' +
        (checked ? 'bg-primary' : 'bg-muted')
      }
      aria-pressed={checked}
    >
      <span
        className={
          'absolute top-1 h-5 w-5 rounded-full bg-background shadow transition-smooth ' +
          (checked ? 'left-6' : 'left-1')
        }
      />
    </button>
  )
}

export default function BatchCreateForm({
  mode = 'dashboard',
}: {
  mode?: 'dashboard' | 'standalone'
}) {
  const router = useRouter()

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
  const [showComplianceDetails, setShowComplianceDetails] = useState(false)

  const [suggestionNote, setSuggestionNote] = useState<string | null>(null)
  const [loadingSuggestion, setLoadingSuggestion] = useState(false)

  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null)
  const [photoBase64, setPhotoBase64] = useState<string | null>(null)
  const [photoName, setPhotoName] = useState('')
  const [photoError, setPhotoError] = useState<string | null>(null)

  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const canProceed = useMemo(() => {
    if (!subcategory.trim() || !location.trim() || Number(quantityTons) <= 0) return false
    if (!complianceMode) return true
    return Object.values(cpcbDetails).every((value) => String(value).trim().length > 0)
  }, [cpcbDetails, complianceMode, location, quantityTons, subcategory])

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
      setPhotoError(null)

      await applySuggestedClassification(primaryCategory, b64)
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
    return null
  }

  const setCpcbField = (field: keyof CPCBDetails, value: string) => {
    setCpcbDetails((prev) => ({ ...prev, [field]: value }))
  }

  const continueToAnalysis = async () => {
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
        photo: photoBase64,
        photo_data_url: photoDataUrl,
        photo_name: photoName,
      }
      sessionStorage.setItem('newBatchPayload', JSON.stringify(payload))
      router.push('/analysis')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Create batch</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Upload a photo, let AI prefill fields, then continue.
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
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between gap-3">
                <span>Material</span>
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
                      Re-run AI
                    </>
                  )}
                </Button>
              </CardTitle>
              <CardDescription>Smart defaults + optional photo-powered autofill.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="rounded-2xl border border-dashed border-border bg-card/50 p-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Material photo</p>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {photoName ? `Selected: ${photoName}` : 'Optional — improves subcategory prediction'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button asChild variant="outline">
                      <label className="cursor-pointer">
                        <Camera className="h-4 w-4 mr-2" />
                        Upload
                        <input hidden accept="image/*" type="file" onChange={handlePhotoChange} />
                      </label>
                    </Button>
                    {photoDataUrl ? (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setPhotoDataUrl(null)
                          setPhotoBase64(null)
                          setPhotoName('')
                          setPhotoError(null)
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
                    className="mt-4 w-full max-h-64 object-cover rounded-xl border border-border"
                  />
                ) : null}

                {photoError ? (
                  <div className="mt-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm">
                    {photoError}
                  </div>
                ) : null}

                <div className="mt-3 text-xs text-muted-foreground">
                  {photoBase64 ? 'AI-ready: this image will be reused for marketplace listings.' : 'No photo yet.'}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {primaryCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPrimaryCategory(cat)}
                    className={
                      'rounded-full px-3 py-1.5 text-xs font-semibold border transition-smooth ' +
                      (primaryCategory === cat
                        ? 'bg-primary/10 border-primary/20 text-foreground'
                        : 'bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted/60')
                    }
                  >
                    {cat}
                  </button>
                ))}
              </div>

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
                    className="mt-2 w-full h-10 rounded-xl border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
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
                  <p className="text-xs text-muted-foreground mt-1">AI suggests this — change only if needed.</p>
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
                    className="mt-2 w-full h-10 rounded-xl border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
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

              {suggestionNote ? (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
                  {suggestionNote}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Compliance (optional)</span>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">{complianceMode ? 'On' : 'Off'}</span>
                  <Toggle checked={complianceMode} onChange={setComplianceMode} />
                </div>
              </CardTitle>
              <CardDescription>
                Enable only if CPCB paperwork is required.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!complianceMode ? (
                <div className="rounded-xl border border-border bg-muted/30 p-3 text-sm text-muted-foreground">
                  Compliance is off.
                </div>
              ) : (
                <>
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
                    {showComplianceDetails ? 'Hide CPCB details' : 'Show CPCB details'}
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
                              className="mt-2 w-full h-10 rounded-xl border border-input bg-background px-3 text-sm"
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
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-24 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Summary</CardTitle>
                <CardDescription>Review once. Then continue.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-sm space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Material</span>
                    <span className="font-semibold">{primaryCategory}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Subcategory</span>
                    <span className="font-semibold truncate max-w-[60%]" title={subcategory}>
                      {subcategory || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Quantity</span>
                    <span className="font-semibold">{quantityTons.toFixed(1)} t</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Location</span>
                    <span className="font-semibold truncate max-w-[60%]" title={location}>
                      {location || '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Photo</span>
                    <span className="font-semibold">{photoDataUrl ? 'Ready' : 'None'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Compliance</span>
                    <span className="font-semibold">{complianceMode ? 'On' : 'Off'}</span>
                  </div>
                </div>

                {formError ? (
                  <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm">
                    {formError}
                  </div>
                ) : null}

                <Button className="w-full" disabled={!canProceed || submitting} onClick={continueToAnalysis}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Continuing…
                    </>
                  ) : (
                    'Analyze & continue'
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
