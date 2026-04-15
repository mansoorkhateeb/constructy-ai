'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Grid,
  Paper,
  Snackbar,
  Stack,
  TextField,
  Typography,
} from '@mui/material'
import { MessageCircle, Search, UserPlus, Recycle } from 'lucide-react'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { api, type MarketplaceInquiry, type MarketplaceListing } from '@/lib/api'
import { karnatakaLocations } from '@/lib/cpcb'

const buyerPresets = [
  {
    label: 'Contractor Buyer (Default)',
    name: 'Buyer',
    phone: '+91-9000000001',
    location: 'Mysuru',
    materials: 'Concrete, Bricks, All CDW',
    pricePerTon: 600,
  },
  {
    label: 'Bengaluru Aggregator',
    name: 'Urban Aggregator',
    phone: '+91-9000002100',
    location: 'Bengaluru',
    materials: 'Concrete, Mixed',
    pricePerTon: 700,
  },
]

const categoryOptions = ['Concrete', 'Bricks-Masonry', 'Wood', 'Mixed', 'Other']

export default function BuyerDashboardPage() {
  const [location, setLocation] = useState('')
  const [category, setCategory] = useState<string | null>(null)
  const [rows, setRows] = useState<MarketplaceListing[]>([])
  const [inquiries, setInquiries] = useState<MarketplaceInquiry[]>([])
  const [loading, setLoading] = useState(true)

  const [buyerName, setBuyerName] = useState('Buyer')
  const [buyerPhone, setBuyerPhone] = useState('+91-9000000001')
  const [buyerLocation, setBuyerLocation] = useState('Mysuru')
  const [buyerMaterialAccepted, setBuyerMaterialAccepted] = useState('Concrete, Bricks, All CDW')
  const [buyerPricePerTon, setBuyerPricePerTon] = useState<number>(600)
  const [regMessage, setRegMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [snackOpen, setSnackOpen] = useState(false)

  const applyBuyerPreset = (label: string) => {
    const preset = buyerPresets.find((option) => option.label === label)
    if (!preset) return
    setBuyerName(preset.name)
    setBuyerPhone(preset.phone)
    setBuyerLocation(preset.location)
    setBuyerMaterialAccepted(preset.materials)
    setBuyerPricePerTon(preset.pricePerTon)
    setLocation(preset.location)
    setSnackOpen(true)
  }

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getMarketplaceListings({
        location: location || undefined,
        category: category || undefined,
      })
      setRows(res.listings)
      const inq = await api.getMarketplaceInquiries({ buyer_phone: buyerPhone })
      setInquiries(inq.inquiries)
    } catch (event) {
      setError(event instanceof Error ? event.message : 'Failed to load buyer data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const registerBuyer = async () => {
    if (!buyerName.trim() || !buyerPhone.trim() || !buyerLocation.trim()) {
      setError('Name, phone and location are required for registration.')
      return
    }
    const rec = await api.registerBuyer({
      name: buyerName.trim(),
      phone: buyerPhone.trim(),
      location: buyerLocation.trim(),
      material_accepted: buyerMaterialAccepted.trim(),
      price_per_ton: Number(buyerPricePerTon || 0),
    })
    setRegMessage(`Registered as buyer: ${rec.name} (${rec.phone})`)
    setLocation(rec.location)
    await load()
  }

  return (
    <Box className="min-h-screen gradient-bg noise-overlay">
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="font-bold flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            RECLAIM-X Buyer
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <Box className="max-w-6xl mx-auto pt-24 pb-12 px-4">
        <Typography variant="h4" fontWeight={800} mb={1}>
          Buyer Dashboard
        </Typography>
        <Typography color="text.secondary" mb={3}>
          Register once, then reuse profile defaults to search and inquire faster.
        </Typography>

        {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
        {regMessage ? <Alert severity="success" sx={{ mb: 2 }}>{regMessage}</Alert> : null}

        <Grid container spacing={3}>
          <Grid item xs={12} lg={5}>
            <Card sx={{ borderRadius: 3, mb: 3 }}>
              <CardHeader title="Register as Buyer" subheader="Autofill preset + one-click registration" />
              <CardContent>
                <Stack spacing={2}>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {buyerPresets.map((preset) => (
                      <Chip key={preset.label} label={preset.label} onClick={() => applyBuyerPreset(preset.label)} clickable />
                    ))}
                  </Stack>
                  <TextField value={buyerName} onChange={(event) => setBuyerName(event.target.value)} label="Buyer name" />
                  <TextField value={buyerPhone} onChange={(event) => setBuyerPhone(event.target.value)} label="Buyer phone" />
                  <Autocomplete
                    options={karnatakaLocations}
                    value={buyerLocation}
                    onChange={(_, value) => setBuyerLocation(value ?? '')}
                    onInputChange={(_, value) => setBuyerLocation(value)}
                    freeSolo
                    renderInput={(params) => <TextField {...params} label="Buyer location" />}
                  />
                  <TextField
                    value={buyerMaterialAccepted}
                    onChange={(event) => setBuyerMaterialAccepted(event.target.value)}
                    label="Materials accepted"
                  />
                  <TextField
                    type="number"
                    value={buyerPricePerTon}
                    onChange={(event) => setBuyerPricePerTon(Number(event.target.value))}
                    label="Preferred price per ton (₹)"
                  />
                  <Button variant="contained" startIcon={<UserPlus size={18} />} onClick={registerBuyer}>
                    Register Buyer
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} lg={7}>
            <Card sx={{ borderRadius: 3, mb: 3 }}>
              <CardHeader title="Search Listings" subheader="Most filters are optional; run with one click." />
              <CardContent>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
                  <Autocomplete
                    options={karnatakaLocations}
                    value={location}
                    onChange={(_, value) => setLocation(value ?? '')}
                    onInputChange={(_, value) => setLocation(value)}
                    freeSolo
                    sx={{ flex: 1 }}
                    renderInput={(params) => <TextField {...params} label="Location" placeholder="e.g. Mysuru" />}
                  />
                  <Autocomplete
                    options={categoryOptions}
                    value={category}
                    onChange={(_, value) => setCategory(value)}
                    sx={{ flex: 1 }}
                    renderInput={(params) => <TextField {...params} label="Category" placeholder="Optional" />}
                  />
                  <Button variant="contained" startIcon={<Search size={18} />} onClick={load}>
                    Search
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            {loading ? (
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography color="text.secondary">Loading listings...</Typography>
              </Paper>
            ) : rows.length === 0 ? (
              <Paper sx={{ p: 3, borderRadius: 3 }}>
                <Typography>No active listings match your filters.</Typography>
              </Paper>
            ) : (
              <Grid container spacing={2}>
                {rows.map((row) => (
                  <Grid item xs={12} md={6} key={row.listing_id}>
                    <Card sx={{ borderRadius: 3, height: '100%' }}>
                      <CardContent>
                        <Stack spacing={1}>
                          <Typography fontWeight={700}>{row.title}</Typography>
                          <Stack direction="row" spacing={1}>
                            <Chip label={row.primary_category} size="small" />
                            <Chip label={`${row.quantity_tons} tons`} size="small" variant="outlined" />
                          </Stack>
                          <Typography variant="body2" color="text.secondary">
                            {row.location} • Seller: {row.seller_name}
                          </Typography>
                          <Typography variant="h6" fontWeight={800}>
                            ₹{row.asking_price_inr.toLocaleString()}
                          </Typography>
                          <Link href={`/marketplace/${row.listing_id}`}>
                            <Button fullWidth variant="contained" startIcon={<MessageCircle size={18} />}>
                              View & Contact
                            </Button>
                          </Link>
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            )}
          </Grid>
        </Grid>

        <Card sx={{ borderRadius: 3, mt: 3 }}>
          <CardHeader title={`My Inquiries (${inquiries.length})`} />
          <CardContent>
            {inquiries.length === 0 ? (
              <Typography color="text.secondary">No inquiries sent yet.</Typography>
            ) : (
              <Stack spacing={1.5}>
                {inquiries.map((inq) => (
                  <Paper key={inq.inquiry_id} variant="outlined" sx={{ p: 2 }}>
                    <Typography variant="body2" fontWeight={600}>{inq.message}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Listing: {inq.listing_id} • Sent: {new Date(inq.created_at).toLocaleString()}
                    </Typography>
                    <Typography variant="caption" display="block" color="success.main">
                      {inq.response_message || 'Seller response pending'}
                    </Typography>
                    {inq.response_contact_phone ? (
                      <Typography variant="caption" color="text.secondary">
                        Contact: {inq.response_contact_phone}
                      </Typography>
                    ) : null}
                  </Paper>
                ))}
              </Stack>
            )}
          </CardContent>
        </Card>
      </Box>

      <Snackbar open={snackOpen} autoHideDuration={2500} onClose={() => setSnackOpen(false)}>
        <Alert onClose={() => setSnackOpen(false)} severity="success" sx={{ width: '100%' }}>
          Buyer profile autofilled.
        </Alert>
      </Snackbar>
    </Box>
  )
}
