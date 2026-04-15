'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  InputAdornment,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { ArrowLeft, BadgeCheck, Megaphone, Recycle, Tags } from 'lucide-react'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { api, type PrimaryCategory } from '@/lib/api'
import { calculatePotentialPayout, revenueModel } from '@/lib/revenue'
import { getLatestListableBatch, linkListing } from '@/lib/batch-store'

type Draft = {
  batchRecord: any
  payload: any
  decision: any
  dpp_enabled: boolean
  marketplace_enabled: boolean
  photo_url?: string
  photo_name?: string
}

const sellerPresets = [
  { label: 'Site Contractor (Default)', name: 'Site Contractor', phone: '+91-9000000000' },
  { label: 'Mysuru C&D Seller', name: 'Mysuru C&D Seller', phone: '+91-9000001100' },
]

export default function NewMarketplaceListingPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [sellerName, setSellerName] = useState(sellerPresets[0].name)
  const [sellerPhone, setSellerPhone] = useState(sellerPresets[0].phone)
  const [askingPrice, setAskingPrice] = useState<number>(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dppStatus, setDppStatus] = useState<string | null>(null)
  const [boostNow, setBoostNow] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [snackOpen, setSnackOpen] = useState(false)
  const [autofilledFallback, setAutofilledFallback] = useState(false)

  const setSessionJsonSafely = (key: string, value: unknown) => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Keep listing flow usable even when sessionStorage is full.
    }
  }

  useEffect(() => {
    const raw = sessionStorage.getItem('marketplaceDraft')
    let parsed: Draft | null = null
    if (raw) {
      parsed = JSON.parse(raw) as Draft
    } else {
      const latest = getLatestListableBatch()
      if (latest) {
        parsed = {
          batchRecord: latest.batchRecord,
          payload: latest.payload,
          decision: latest.decision,
          dpp_enabled: Boolean(latest.batchRecord?.compliance_mode),
          marketplace_enabled: true,
          photo_url: latest.payload?.photo_data_url,
          photo_name: latest.payload?.photo_name,
        }
        setAutofilledFallback(true)
      }
    }
    if (!parsed) return
    if (raw && parsed?.batchRecord?.batch_id) {
      // normalize incoming draft so refresh/back navigation still keeps prefill stable
      setSessionJsonSafely('marketplaceDraft', parsed)
    }
    setDraft(parsed)
    const p = parsed.payload
    const d = parsed.decision
    const suggested = Number(d?.economic_value_inr ?? 0)
    setAskingPrice(suggested)
    setTitle(`${p?.primary_category} ${p?.subcategory} - ${p?.quantity_tons} tons`)
    setDescription(
      `Batch ${parsed.batchRecord?.batch_id}. ${p?.primary_category} (${p?.subcategory}), ${p?.quantity_tons} tons at ${p?.location}.`
    )
  }, [])

  const suggestedPrice = useMemo(() => Number(draft?.decision?.economic_value_inr ?? 0), [draft])
  const pricingBreakdown = useMemo(
    () =>
      calculatePotentialPayout({
        askingPriceInr: Number(askingPrice || 0),
        primaryCategory: draft?.payload?.primary_category,
      }),
    [askingPrice, draft?.payload?.primary_category]
  )

  const autofillSeller = (label: string) => {
    const preset = sellerPresets.find((item) => item.label === label)
    if (!preset) return
    setSellerName(preset.name)
    setSellerPhone(preset.phone)
    setSnackOpen(true)
  }

  const validateForm = () => {
    if (!draft) return 'Missing batch draft. Please go back to analysis page.'
    if (!title.trim()) return 'Title is required.'
    if (!description.trim()) return 'Description is required.'
    if (!sellerName.trim()) return 'Seller name is required.'
    if (!sellerPhone.trim()) return 'Seller phone is required.'
    if (!askingPrice || askingPrice < 0) return 'Enter a valid asking price.'
    return null
  }

  const submit = async () => {
    const validationError = validateForm()
    if (validationError) {
      setError(validationError)
      return
    }

    if (!draft) return
    setLoading(true)
    setError(null)
    try {
      const p = draft.payload
      const photoUrl =
        draft.photo_url ??
        p?.photo_data_url ??
        (p?.photo ? `data:image/jpeg;base64,${p.photo}` : undefined)

      const listing = await api.createMarketplaceListing({
        batch_id: draft.batchRecord.batch_id,
        title: title.trim(),
        description: description.trim(),
        primary_category: p.primary_category as PrimaryCategory,
        subcategory: p.subcategory,
        quantity_tons: Number(p.quantity_tons),
        location: p.location,
        seller_name: sellerName.trim(),
        seller_phone: sellerPhone.trim(),
        asking_price_inr: askingPrice,
        suggested_price_inr: suggestedPrice,
        compliance_mode: !!draft.batchRecord.compliance_mode,
        dpp_enabled: !!draft.dpp_enabled,
        blockchain_hash: draft.batchRecord.blockchain_hash,
        photo_url: photoUrl,
        verification_status: draft.batchRecord.verification_status,
      })

      linkListing(draft.batchRecord.batch_id, listing.listing_id)
      if (draft.dpp_enabled) {
        let dppId = draft.batchRecord?.dpp_id as string | undefined
        if (!dppId) {
          const dpp = await api.registerDpp({
            batch_id: draft.batchRecord.batch_id,
            listing_id: listing.listing_id,
            material_category: String(p.primary_category),
            quantity_tons: Number(p.quantity_tons),
            location: String(p.location),
            owner: sellerName,
            blockchain_hash: draft.batchRecord.blockchain_hash,
          })
          dppId = dpp.dpp_id
          setDppStatus(`DPP created: ${dpp.dpp_id} • Chain TX: ${dpp.chain_tx_hash?.slice(0, 12) ?? 'n/a'}...`)
        }
        if (dppId) {
          const linked = await api.linkDppListing({ dpp_id: dppId, listing_id: listing.listing_id })
          setDppStatus(`DPP linked: ${linked.dpp_id} • Listing: ${linked.listing_id}`)
        }
      }
      if (boostNow) {
        await api.boostMarketplaceListing(listing.listing_id, { days: 7, fee_inr: 499, plan: 'starter' })
      }
      window.location.href = `/marketplace/${listing.listing_id}`
    } catch (event) {
      setError(event instanceof Error ? event.message : 'Failed to create listing')
    } finally {
      setLoading(false)
      setConfirmOpen(false)
    }
  }

  return (
    <Box className="min-h-screen gradient-bg noise-overlay">
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="font-bold flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            RECLAIM-X
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <Box className="max-w-5xl mx-auto pt-24 pb-12 px-4">
        <Typography variant="h4" fontWeight={800} mb={1}>
          Create Marketplace Listing
        </Typography>
        <Typography color="text.secondary" mb={3}>
          Listing form is pre-filled from batch analysis so publishing feels effortless.
        </Typography>
        {autofilledFallback ? (
          <Alert severity="info" sx={{ mb: 2 }}>
            Autofilled from your latest active batch draft.
          </Alert>
        ) : null}

        {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
        {dppStatus ? <Alert severity="info" sx={{ mb: 2 }}>{dppStatus}</Alert> : null}
        <Alert severity="success" sx={{ mb: 2 }}>
          Revenue rule: 10% convenience fee per batch (capped at ₹2,000) + B2B seller commission (minimum 5%, category-based).
        </Alert>

        <Grid container spacing={3}>
          <Grid item xs={12} md={8}>
            <Card sx={{ borderRadius: 4 }}>
              <CardHeader title="Listing Form" />
              <CardContent>
                <Stack spacing={2.5}>
                  <TextField
                    label="Title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    fullWidth
                    helperText="Already pre-filled from category + quantity"
                  />
                  <TextField
                    label="Description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    fullWidth
                    multiline
                    minRows={4}
                    helperText="Auto-generated summary; edit only if needed"
                  />

                  {draft?.photo_url || draft?.payload?.photo_data_url || draft?.payload?.photo ? (
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                      <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                        Listing photo
                      </Typography>
                      <Box
                        component="img"
                        src={
                          draft.photo_url ??
                          draft.payload?.photo_data_url ??
                          (draft.payload?.photo ? `data:image/jpeg;base64,${draft.payload.photo}` : '')
                        }
                        alt={draft.photo_name || 'Batch photo'}
                        sx={{
                          width: '100%',
                          maxHeight: 240,
                          objectFit: 'cover',
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: 'divider',
                          backgroundColor: 'background.paper',
                        }}
                      />
                      <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                        Reused from batch creation (AI-ready).
                      </Typography>
                    </Paper>
                  ) : null}

                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                      <TextField
                        label="Seller Name"
                        value={sellerName}
                        onChange={(event) => setSellerName(event.target.value)}
                        fullWidth
                      />
                      <TextField
                        label="Seller Phone"
                        value={sellerPhone}
                        onChange={(event) => setSellerPhone(event.target.value)}
                        fullWidth
                      />
                    </Stack>
                    <Stack direction="row" spacing={1} mt={1.5}>
                      {sellerPresets.map((preset) => (
                        <Button key={preset.label} size="small" variant="outlined" onClick={() => autofillSeller(preset.label)}>
                          {preset.label}
                        </Button>
                      ))}
                    </Stack>
                  </Paper>

                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Suggested Price (₹)"
                        value={suggestedPrice}
                        disabled
                        fullWidth
                        InputProps={{
                          startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                        }}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Asking Price (₹)"
                        type="number"
                        value={askingPrice}
                        onChange={(event) => setAskingPrice(Number(event.target.value))}
                        fullWidth
                        InputProps={{
                          startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                        }}
                        helperText="Defaults to suggested price for one-click publish"
                      />
                    </Grid>
                  </Grid>

                  <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                    <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                      Fee Breakdown Preview
                    </Typography>
                    <Typography variant="body2">
                      Convenience fee ({revenueModel.convenienceFeePercent}% capped at ₹{revenueModel.convenienceFeeCapInr.toLocaleString()}): ₹{pricingBreakdown.convenienceFee.toLocaleString()}
                    </Typography>
                    <Typography variant="body2">
                      B2B seller commission ({pricingBreakdown.b2bCommissionPercent}%): ₹{pricingBreakdown.b2bCommissionFee.toLocaleString()}
                    </Typography>
                    <Typography variant="body2" fontWeight={700}>
                      Estimated total fees: ₹{pricingBreakdown.totalFees.toLocaleString()}
                    </Typography>
                    <Typography variant="body2" color="success.main" fontWeight={700}>
                      Estimated seller net: ₹{pricingBreakdown.sellerNet.toLocaleString()}
                    </Typography>
                  </Paper>

                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={boostNow}
                        onChange={(_, checked) => setBoostNow(checked)}
                      />
                    }
                    label={
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Megaphone size={16} />
                        <span>Boost listing now (₹499 / 7 days)</span>
                      </Stack>
                    }
                  />

                  <Stack direction="row" spacing={1.5}>
                    <Link href="/analysis">
                      <Button variant="outlined" startIcon={<ArrowLeft size={18} />}>
                        Back
                      </Button>
                    </Link>
                    <Button
                      variant="contained"
                      startIcon={<Tags size={18} />}
                      disabled={!draft}
                      onClick={() => {
                        setError(null)
                        setConfirmOpen(true)
                      }}
                    >
                      Publish Listing
                    </Button>
                  </Stack>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={4}>
            <Paper elevation={2} sx={{ p: 2.5, borderRadius: 4, position: 'sticky', top: 92 }}>
              <Typography variant="h6" fontWeight={700} gutterBottom>
                Quick Summary
              </Typography>
              <Typography variant="body2"><strong>Batch:</strong> {draft?.batchRecord?.batch_id ?? 'n/a'}</Typography>
              <Typography variant="body2"><strong>DPP:</strong> {draft?.dpp_enabled ? 'Enabled' : 'Disabled'}</Typography>
              <Typography variant="body2"><strong>Boost:</strong> {boostNow ? 'Yes' : 'No'}</Typography>
              <Typography variant="body2"><strong>Price:</strong> ₹{Number(askingPrice || 0).toLocaleString()}</Typography>
              <Typography variant="body2"><strong>Est. Fees:</strong> ₹{pricingBreakdown.totalFees.toLocaleString()}</Typography>
              <Typography variant="body2"><strong>Est. Net:</strong> ₹{pricingBreakdown.sellerNet.toLocaleString()}</Typography>
            </Paper>
          </Grid>
        </Grid>
      </Box>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Confirm publication</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            One click from here will publish the listing and optionally trigger DPP linking/boost.
          </Typography>
          <Stack spacing={1} mt={2}>
            <Typography variant="body2"><strong>Title:</strong> {title}</Typography>
            <Typography variant="body2"><strong>Seller:</strong> {sellerName}</Typography>
            <Typography variant="body2"><strong>Price:</strong> ₹{Number(askingPrice || 0).toLocaleString()}</Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Back</Button>
          <Button onClick={submit} disabled={loading} variant="contained" startIcon={<BadgeCheck size={18} />}>
            {loading ? 'Publishing...' : 'Confirm & Publish'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={snackOpen} autoHideDuration={2500} onClose={() => setSnackOpen(false)}>
        <Alert onClose={() => setSnackOpen(false)} severity="success" sx={{ width: '100%' }}>
          Seller details autofilled.
        </Alert>
      </Snackbar>
    </Box>
  )
}
