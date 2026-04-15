'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Alert,
  Autocomplete,
  Avatar,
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
  Divider,
  Typography,
} from '@mui/material'
import { MessageCircle, Search, UserPlus, Recycle, Sparkles, MapPin, PhoneCall, Filter } from 'lucide-react'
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

const categoryOptions = ['Concrete', 'Metal', 'Bricks-Masonry', 'Wood', 'Mixed', 'Other']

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
        <div className="app-container h-16 flex items-center justify-between">
          <Link href="/dashboard" className="font-bold flex items-center gap-2">
            <div className="w-8 h-8 rounded-2xl gradient-primary flex items-center justify-center shadow-sm shadow-primary/25">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            RECLAIM-X Buyer
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <Box className="app-container pt-24 pb-14">
        <Stack spacing={1.25} mb={4}>
          <span className="kicker">
            <Sparkles size={12} />
            Buyer workspace
          </span>
          <Typography variant="h4" sx={{ lineHeight: 1.15 }}>
            Buyer Dashboard
          </Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 760 }}>
            Register once, keep your profile handy, and discover relevant listings quickly with tighter filters and less manual effort.
          </Typography>
        </Stack>

        {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
        {regMessage ? <Alert severity="success" sx={{ mb: 2 }}>{regMessage}</Alert> : null}

        <Grid container spacing={3.2}>
          <Grid item xs={12} lg={5}>
            <Card sx={{ borderRadius: 4, mb: 3 }}>
              <CardHeader
                avatar={
                  <Avatar sx={{ bgcolor: 'primary.main', width: 36, height: 36 }}>
                    <UserPlus size={18} />
                  </Avatar>
                }
                title="Register as Buyer"
                subheader="Autofill profile presets and save your default buying context."
              />
              <CardContent>
                <Stack spacing={2.2}>
                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    {buyerPresets.map((preset) => (
                      <Chip key={preset.label} label={preset.label} onClick={() => applyBuyerPreset(preset.label)} clickable />
                    ))}
                  </Stack>
                  <Divider />
                  <TextField value={buyerName} onChange={(event) => setBuyerName(event.target.value)} label="Buyer name" />
                  <TextField
                    value={buyerPhone}
                    onChange={(event) => setBuyerPhone(event.target.value)}
                    label="Buyer phone"
                    InputProps={{
                      startAdornment: (
                        <Box sx={{ display: 'inline-flex', mr: 1.1, color: 'text.secondary' }}>
                          <PhoneCall size={15} />
                        </Box>
                      ),
                    }}
                  />
                  <Autocomplete
                    options={karnatakaLocations}
                    value={buyerLocation}
                    onChange={(_, value) => setBuyerLocation(value ?? '')}
                    onInputChange={(_, value) => setBuyerLocation(value)}
                    freeSolo
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Buyer location"
                        InputProps={{
                          ...params.InputProps,
                          startAdornment: (
                            <>
                              <Box sx={{ display: 'inline-flex', mr: 1.1, color: 'text.secondary' }}>
                                <MapPin size={15} />
                              </Box>
                              {params.InputProps.startAdornment}
                            </>
                          ),
                        }}
                      />
                    )}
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
                  <Button variant="contained" startIcon={<UserPlus size={18} />} onClick={registerBuyer} sx={{ mt: 0.5, height: 42 }}>
                    Register Buyer
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            <Card sx={{ borderRadius: 4 }}>
              <CardHeader
                title="Quick tips"
                subheader="Use this pattern to speed up inquiry flow."
              />
              <CardContent>
                <Stack spacing={1.2}>
                  <Typography variant="body2" color="text.secondary">1. Choose a preset closest to your buying pattern.</Typography>
                  <Typography variant="body2" color="text.secondary">2. Narrow by location first, then category only if needed.</Typography>
                  <Typography variant="body2" color="text.secondary">3. Open listing details to contact seller with context.</Typography>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} lg={7}>
            <Card sx={{ borderRadius: 4, mb: 3 }}>
              <CardHeader
                avatar={
                  <Avatar sx={{ bgcolor: 'secondary.main', color: 'secondary.contrastText', width: 36, height: 36 }}>
                    <Filter size={18} />
                  </Avatar>
                }
                title="Search Listings"
                subheader="Most filters are optional. Keep it broad or go precise in seconds."
              />
              <CardContent>
                <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.1}>
                  <Autocomplete
                    options={karnatakaLocations}
                    value={location}
                    onChange={(_, value) => setLocation(value ?? '')}
                    onInputChange={(_, value) => setLocation(value)}
                    freeSolo
                    sx={{ flex: 1 }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Location"
                        placeholder="e.g. Mysuru"
                        InputProps={{
                          ...params.InputProps,
                          startAdornment: (
                            <>
                              <Box sx={{ display: 'inline-flex', mr: 1.1, color: 'text.secondary' }}>
                                <MapPin size={15} />
                              </Box>
                              {params.InputProps.startAdornment}
                            </>
                          ),
                        }}
                      />
                    )}
                  />
                  <Autocomplete
                    options={categoryOptions}
                    value={category}
                    onChange={(_, value) => setCategory(value)}
                    sx={{ flex: 1 }}
                    renderInput={(params) => <TextField {...params} label="Category" placeholder="Optional" />}
                  />
                  <Button variant="contained" startIcon={<Search size={18} />} onClick={load} sx={{ minHeight: 40 }}>
                    Search
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            {loading ? (
              <Paper sx={{ p: 3.2, borderRadius: 3.5 }}>
                <Typography color="text.secondary">Loading listings...</Typography>
              </Paper>
            ) : rows.length === 0 ? (
              <Paper sx={{ p: 3.2, borderRadius: 3.5 }}>
                <Typography>No active listings match your filters.</Typography>
              </Paper>
            ) : (
              <Grid container spacing={2.1}>
                {rows.map((row) => (
                  <Grid item xs={12} md={6} key={row.listing_id}>
                    <Card sx={{ borderRadius: 4, height: '100%' }}>
                      <CardContent sx={{ p: 2.3 }}>
                        <Stack spacing={1.3}>
                          <Typography fontWeight={700} sx={{ lineHeight: 1.28 }}>{row.title}</Typography>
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
                            <Button fullWidth variant="contained" startIcon={<MessageCircle size={18} />} sx={{ mt: 0.5, minHeight: 38 }}>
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

        <Card sx={{ borderRadius: 4, mt: 3.2 }}>
          <CardHeader title={`My Inquiries (${inquiries.length})`} />
          <CardContent>
            {inquiries.length === 0 ? (
              <Typography color="text.secondary">No inquiries sent yet.</Typography>
            ) : (
              <Stack spacing={1.7}>
                {inquiries.map((inq) => (
                  <Paper key={inq.inquiry_id} variant="outlined" sx={{ p: 2.2, borderRadius: 2.6 }}>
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
