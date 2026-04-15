'use client'

import { ChangeEvent, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormHelperText,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material'
import { Camera, CheckCircle2, Info, Recycle, Sparkles } from 'lucide-react'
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
  photo?: string | null
}

const primaryCategories: PrimaryCategory[] = ['Concrete', 'Bricks-Masonry', 'Wood', 'Mixed', 'Other']
const tagLevels: TagLevel[] = ['Low', 'Medium', 'High']
const defaultSubcategories: Record<PrimaryCategory, string[]> = {
  Concrete: ['Plain', 'Reinforced', 'Crushed'],
  'Bricks-Masonry': ['Clay Brick', 'Fly-ash Brick', 'Mortar Debris'],
  Wood: ['Softwood', 'Hardwood', 'Particleboard'],
  Mixed: ['General Mix', 'Sorted Mix'],
  Other: ['Unknown', 'Hazardous'],
}

export default function NewBatchPage() {
  const router = useRouter()
  const [primaryCategory, setPrimaryCategory] = useState<PrimaryCategory>('Concrete')
  const [subcategory, setSubcategory] = useState('Reinforced')
  const [availableSubcategories, setAvailableSubcategories] = useState<string[]>(defaultSubcategories.Concrete)
  const [metalPresence, setMetalPresence] = useState<TagLevel>('Medium')
  const [contamination, setContamination] = useState<TagLevel>('Low')
  const [quantityTons, setQuantityTons] = useState<number>(12)
  const [location, setLocation] = useState('Mysuru')
  const [complianceMode, setComplianceMode] = useState(false)
  const [presetName, setPresetName] = useState(cpcbPresets[0].name)
  const [cpcbDetails, setCpcbDetails] = useState<CPCBDetails>(() => buildCpcbDefaults('Concrete'))
  const [suggestionNote, setSuggestionNote] = useState<string | null>(null)
  const [loadingSuggestion, setLoadingSuggestion] = useState(false)
  const [photoBase64, setPhotoBase64] = useState<string | null>(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null)
  const [photoName, setPhotoName] = useState<string>('')
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [toastOpen, setToastOpen] = useState(false)

  const canProceed = useMemo(() => {
    if (!subcategory.trim() || !location.trim() || Number(quantityTons) <= 0) return false
    if (!complianceMode) return true
    return Object.values(cpcbDetails).every((value) => String(value).trim().length > 0)
  }, [cpcbDetails, complianceMode, location, quantityTons, subcategory])

  const applySuggestedClassification = async (category: PrimaryCategory, imageBase64?: string | null) => {
    setLoadingSuggestion(true)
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
        `Autofilled from AI suggestion (${Math.round(response.suggestion.confidence * 100)}%): ${response.suggestion.reasoning}`
      )
      setToastOpen(true)
    } catch (error) {
      setAvailableSubcategories(defaultSubcategories[category])
      setSubcategory(defaultSubcategories[category][0])
      setSuggestionNote('Used smart defaults because AI suggestion was unavailable.')
    } finally {
      setLoadingSuggestion(false)
    }
  }

  useEffect(() => {
    applySuggestedClassification(primaryCategory, photoBase64)
    setCpcbDetails(buildCpcbDefaults(primaryCategory, presetName))
  }, [photoBase64, primaryCategory, presetName])

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl)
    }
  }, [photoPreviewUrl])

  const toBase64Data = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => {
        const value = reader.result
        if (typeof value !== 'string') {
          reject(new Error('Unable to read file'))
          return
        }
        const commaIndex = value.indexOf(',')
        resolve(commaIndex >= 0 ? value.slice(commaIndex + 1) : value)
      }
      reader.onerror = () => reject(new Error('Unable to read file'))
      reader.readAsDataURL(file)
    })

  const handlePhotoChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const maxBytes = 8 * 1024 * 1024
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please upload an image file (JPG, PNG, WEBP).')
      return
    }
    if (file.size > maxBytes) {
      setPhotoError('Image too large. Please upload under 8 MB.')
      return
    }

    try {
      const base64 = await toBase64Data(file)
      if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl)
      setPhotoBase64(base64)
      setPhotoPreviewUrl(URL.createObjectURL(file))
      setPhotoName(file.name)
      setPhotoError(null)
      await applySuggestedClassification(primaryCategory, base64)
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : 'Failed to read image')
    }
  }

  const setCpcbField = (field: keyof CPCBDetails, value: string) => {
    setCpcbDetails((prev) => ({ ...prev, [field]: value }))
  }

  const validate = () => {
    if (!subcategory.trim()) return 'Please choose a subcategory.'
    if (!location.trim()) return 'Please provide location.'
    if (!quantityTons || quantityTons <= 0) return 'Quantity must be more than 0.'
    if (complianceMode && Object.values(cpcbDetails).some((value) => !String(value).trim())) {
      return 'Please complete all CPCB fields or use Autofill CPCB.'
    }
    return null
  }

  const continueToAnalysis = async () => {
    const validationError = validate()
    if (validationError) {
      setFormError(validationError)
      return
    }
    setSubmitting(true)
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
      }
      sessionStorage.setItem('newBatchPayload', JSON.stringify(payload))
      router.push('/analysis')
    } finally {
      setSubmitting(false)
      setShowConfirmDialog(false)
    }
  }

  return (
    <Box className="min-h-screen gradient-bg noise-overlay">
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-6xl mx-auto h-16 px-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2 font-bold">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            RECLAIM-X Batch Flow
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <Box className="max-w-6xl mx-auto pt-24 pb-12 px-4">
        <Paper elevation={3} sx={{ p: 3, mb: 3, borderRadius: 3, backgroundColor: 'background.paper' }}>
          <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" spacing={2}>
            <Box>
              <Typography variant="h4" fontWeight={800}>
                New Batch (Fast Entry)
              </Typography>
              <Typography color="text.secondary">
                Smart autofill + grouped controls to finish in under a minute.
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              <Chip label="1. Material" color="primary" variant="filled" />
              <Chip label="2. Quality" color="primary" variant="outlined" />
              <Chip label="3. Compliance (optional)" color="primary" variant="outlined" />
            </Stack>
          </Stack>
        </Paper>

        <Grid container spacing={3}>
          <Grid item xs={12} lg={8}>
            <Card sx={{ borderRadius: 3, mb: 3 }}>
              <CardHeader
                title="Material Details"
                subheader="Upload photo first for AI subtype detection, then tweak only if needed."
              />
              <CardContent>
                <Stack spacing={3}>
                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Stack spacing={1.5}>
                      <Typography variant="subtitle2" fontWeight={700}>
                        Material Photo (AI Input)
                      </Typography>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                        <Button
                          component="label"
                          variant="contained"
                          startIcon={<Camera size={18} />}
                        >
                          Upload Photo
                          <input hidden accept="image/*" type="file" onChange={handlePhotoChange} />
                        </Button>
                        <Typography variant="body2" color="text.secondary">
                          {photoName ? `Selected: ${photoName}` : 'Upload a material photo to improve subtype accuracy.'}
                        </Typography>
                      </Stack>
                      {photoPreviewUrl ? (
                        <Box
                          component="img"
                          src={photoPreviewUrl}
                          alt="Uploaded waste material"
                          sx={{
                            width: '100%',
                            maxHeight: 260,
                            objectFit: 'cover',
                            borderRadius: 2,
                            border: '1px solid',
                            borderColor: 'divider',
                          }}
                        />
                      ) : null}
                      {photoError ? <Alert severity="error">{photoError}</Alert> : null}
                      <Alert severity={photoBase64 ? 'success' : 'info'}>
                        {photoBase64
                          ? 'Photo ready. AI classification will use this image.'
                          : 'No photo yet. AI will use category-only fallback until a photo is uploaded.'}
                      </Alert>
                    </Stack>
                  </Paper>

                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {primaryCategories.map((option) => (
                      <Chip
                        key={option}
                        label={option}
                        color={primaryCategory === option ? 'primary' : 'default'}
                        onClick={() => setPrimaryCategory(option)}
                        clickable
                      />
                    ))}
                  </Stack>

                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <FormControl fullWidth>
                        <InputLabel id="primary-category-label">Primary Category</InputLabel>
                        <Select
                          labelId="primary-category-label"
                          value={primaryCategory}
                          label="Primary Category"
                          onChange={(event) => setPrimaryCategory(event.target.value as PrimaryCategory)}
                        >
                          {primaryCategories.map((option) => (
                            <MenuItem key={option} value={option}>
                              {option}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={6}>
                      <Autocomplete
                        options={availableSubcategories}
                        value={subcategory}
                        onChange={(_, value) => setSubcategory(value ?? '')}
                        onInputChange={(_, value) => setSubcategory(value)}
                        freeSolo
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Subcategory"
                            placeholder="Pick or type subcategory"
                            helperText="Suggested automatically from category"
                          />
                        )}
                      />
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <FormControl fullWidth>
                        <InputLabel id="metal-label">Metal Presence</InputLabel>
                        <Select
                          labelId="metal-label"
                          value={metalPresence}
                          label="Metal Presence"
                          onChange={(event) => setMetalPresence(event.target.value as TagLevel)}
                        >
                          {tagLevels.map((level) => (
                            <MenuItem key={level} value={level}>
                              {level}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <FormControl fullWidth>
                        <InputLabel id="contamination-label">Contamination</InputLabel>
                        <Select
                          labelId="contamination-label"
                          value={contamination}
                          label="Contamination"
                          onChange={(event) => setContamination(event.target.value as TagLevel)}
                        >
                          {tagLevels.map((level) => (
                            <MenuItem key={level} value={level}>
                              {level}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    </Grid>

                    <Grid item xs={12} md={4}>
                      <TextField
                        fullWidth
                        type="number"
                        label="Quantity (tons)"
                        value={quantityTons}
                        onChange={(event) => setQuantityTons(Number(event.target.value))}
                        inputProps={{ min: 0.1, step: 0.1 }}
                        helperText="Default is optimized for demo batches"
                      />
                    </Grid>

                    <Grid item xs={12}>
                      <Autocomplete
                        options={karnatakaLocations}
                        value={location}
                        onChange={(_, value) => setLocation(value ?? '')}
                        onInputChange={(_, value) => setLocation(value)}
                        freeSolo
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Location"
                            placeholder="Start typing city (e.g., Mysuru)"
                            helperText="Nearby buyer matching uses this field"
                          />
                        )}
                      />
                    </Grid>
                  </Grid>

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <Button
                      variant="outlined"
                      startIcon={<Sparkles size={18} />}
                      onClick={() => applySuggestedClassification(primaryCategory, photoBase64)}
                      disabled={loadingSuggestion}
                    >
                      {loadingSuggestion ? 'Running AI Classification...' : 'Re-run AI Classification'}
                    </Button>
                    <Tooltip title="Uses uploaded photo + category to suggest subcategory and quality tags.">
                      <Chip icon={<Info size={16} />} label="AI-assisted field suggestions" />
                    </Tooltip>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>

            <Card sx={{ borderRadius: 3 }}>
              <CardHeader
                title="CPCB Compliance"
                subheader="Optional. Turn on only when compliance paperwork is required."
              />
              <CardContent>
                <Stack spacing={2.5}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={complianceMode}
                        onChange={(_, checked) => setComplianceMode(checked)}
                      />
                    }
                    label="Enable compliance mode"
                  />

                  {complianceMode ? (
                    <>
                      <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                          <FormControl fullWidth>
                            <InputLabel id="preset-label">Site Preset</InputLabel>
                            <Select
                              labelId="preset-label"
                              label="Site Preset"
                              value={presetName}
                              onChange={(event) => setPresetName(event.target.value)}
                            >
                              {cpcbPresets.map((preset) => (
                                <MenuItem key={preset.name} value={preset.name}>
                                  {preset.name}
                                </MenuItem>
                              ))}
                            </Select>
                            <FormHelperText>
                              Select once and auto-fill all CPCB fields.
                            </FormHelperText>
                          </FormControl>
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <Button
                            fullWidth
                            variant="outlined"
                            onClick={() => setCpcbDetails(buildCpcbDefaults(primaryCategory, presetName))}
                          >
                            Autofill CPCB From Preset
                          </Button>
                        </Grid>
                      </Grid>

                      <Grid container spacing={2}>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Occupier Name"
                            value={cpcbDetails.occupier_name}
                            onChange={(event) => setCpcbField('occupier_name', event.target.value)}
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Occupier Address"
                            value={cpcbDetails.occupier_address}
                            onChange={(event) => setCpcbField('occupier_address', event.target.value)}
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Authorization Number"
                            value={cpcbDetails.authorization_number}
                            onChange={(event) =>
                              setCpcbField('authorization_number', event.target.value)
                            }
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Waste Category"
                            value={cpcbDetails.waste_category}
                            onChange={(event) => setCpcbField('waste_category', event.target.value)}
                            placeholder={wasteCategoryByPrimary[primaryCategory]}
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Manifest Number"
                            value={cpcbDetails.manifest_number}
                            onChange={(event) => setCpcbField('manifest_number', event.target.value)}
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            type="date"
                            label="Dispatch Date"
                            value={cpcbDetails.dispatch_date}
                            onChange={(event) => setCpcbField('dispatch_date', event.target.value)}
                            InputLabelProps={{ shrink: true }}
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Transporter Name"
                            value={cpcbDetails.transporter_name}
                            onChange={(event) => setCpcbField('transporter_name', event.target.value)}
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Vehicle Number"
                            value={cpcbDetails.transporter_vehicle_number}
                            onChange={(event) =>
                              setCpcbField('transporter_vehicle_number', event.target.value)
                            }
                          />
                        </Grid>
                        <Grid item xs={12} md={4}>
                          <TextField
                            fullWidth
                            label="Transporter Contact"
                            value={cpcbDetails.transporter_contact}
                            onChange={(event) =>
                              setCpcbField('transporter_contact', event.target.value)
                            }
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Receiver Facility Name"
                            value={cpcbDetails.receiver_facility_name}
                            onChange={(event) =>
                              setCpcbField('receiver_facility_name', event.target.value)
                            }
                          />
                        </Grid>
                        <Grid item xs={12} md={6}>
                          <TextField
                            fullWidth
                            label="Receiver Facility Address"
                            value={cpcbDetails.receiver_facility_address}
                            onChange={(event) =>
                              setCpcbField('receiver_facility_address', event.target.value)
                            }
                          />
                        </Grid>
                      </Grid>
                    </>
                  ) : (
                    <Alert severity="info">Compliance is off. You can still complete the batch quickly.</Alert>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} lg={4}>
            <Paper elevation={2} sx={{ p: 2.5, borderRadius: 3, position: 'sticky', top: 92 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Smart Summary
              </Typography>
              <Stack spacing={1}>
                <Typography variant="body2">
                  <strong>Category:</strong> {primaryCategory} / {subcategory || '—'}
                </Typography>
                <Typography variant="body2">
                  <strong>Quality Tags:</strong> Metal {metalPresence}, Contamination {contamination}
                </Typography>
                <Typography variant="body2">
                  <strong>Photo:</strong> {photoName || 'Not uploaded'}
                </Typography>
                <Typography variant="body2">
                  <strong>Quantity:</strong> {quantityTons || 0} tons
                </Typography>
                <Typography variant="body2">
                  <strong>Location:</strong> {location || '—'}
                </Typography>
                <Typography variant="body2">
                  <strong>Compliance:</strong> {complianceMode ? 'Enabled' : 'Disabled'}
                </Typography>
              </Stack>

              {suggestionNote ? (
                <Alert severity="success" sx={{ mt: 2 }}>
                  {suggestionNote}
                </Alert>
              ) : null}

              {formError ? (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {formError}
                </Alert>
              ) : null}

              <Stack direction="row" spacing={1.5} mt={3}>
                <Button
                  fullWidth
                  variant="contained"
                  endIcon={<Sparkles size={16} />}
                  disabled={!canProceed}
                  onClick={() => {
                    setFormError(null)
                    setShowConfirmDialog(true)
                  }}
                >
                  Analyze & Continue
                </Button>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      <Dialog open={showConfirmDialog} onClose={() => setShowConfirmDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm batch details</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" mb={2}>
            Review once, then we’ll run decision + valuation automatically.
          </Typography>
          <Stack spacing={1}>
            <Typography variant="body2">
              <strong>Material:</strong> {primaryCategory} / {subcategory}
            </Typography>
            <Typography variant="body2">
              <strong>Quantity:</strong> {quantityTons} tons
            </Typography>
            <Typography variant="body2">
              <strong>Location:</strong> {location}
            </Typography>
            <Typography variant="body2">
              <strong>Compliance:</strong> {complianceMode ? 'Enabled' : 'Disabled'}
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowConfirmDialog(false)}>Back</Button>
          <Button
            onClick={continueToAnalysis}
            disabled={!canProceed || submitting}
            variant="contained"
            startIcon={<CheckCircle2 size={18} />}
          >
            {submitting ? 'Continuing...' : 'Confirm & Continue'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={toastOpen} autoHideDuration={3000} onClose={() => setToastOpen(false)}>
        <Alert onClose={() => setToastOpen(false)} severity="success" sx={{ width: '100%' }}>
          Smart autofill applied.
        </Alert>
      </Snackbar>
    </Box>
  )
}
