'use client'

// Updated for final realistic MVP - Caveat fixes applied
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { UserRound, Search, Recycle, Sparkles, Inbox } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { api, MarketplaceInquiry, MarketplaceListing } from '@/lib/api'

export default function BuyerDashboardPage() {
  const [location, setLocation] = useState('')
  const [category, setCategory] = useState('')
  const [rows, setRows] = useState<MarketplaceListing[]>([])
  const [inquiries, setInquiries] = useState<MarketplaceInquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [buyerName, setBuyerName] = useState('Buyer')
  const [buyerPhone, setBuyerPhone] = useState('+91-9000000001')
  const [buyerLocation, setBuyerLocation] = useState('Mysuru')
  const [buyerMaterialAccepted, setBuyerMaterialAccepted] = useState('Concrete, Bricks, All CDW')
  const [buyerPricePerTon, setBuyerPricePerTon] = useState<number>(600)
  const [regMessage, setRegMessage] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.getMarketplaceListings({
        location: location || undefined,
        category: category || undefined,
      })
      setRows(res.listings)
      const inq = await api.getMarketplaceInquiries({ buyer_phone: buyerPhone })
      setInquiries(inq.inquiries)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const registerBuyer = async () => {
    const rec = await api.registerBuyer({
      name: buyerName.trim(),
      phone: buyerPhone.trim(),
      location: buyerLocation.trim(),
      material_accepted: buyerMaterialAccepted.trim(),
      price_per_ton: Number(buyerPricePerTon || 0),
    })
    setRegMessage(`Registered as buyer: ${rec.name} (${rec.phone})`)
    await load()
  }

  return (
    <div className="min-h-screen gradient-bg noise-overlay">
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

      <main className="max-w-6xl mx-auto pt-24 pb-12 px-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-2 mb-2">
            <Badge className="bg-primary/20 text-primary border-primary/30">
              <Sparkles className="w-3 h-3 mr-1" />
              Buyer Discovery
            </Badge>
          </div>
          <h1 className="text-3xl font-black mb-2">Buyer Dashboard</h1>
          <p className="text-muted-foreground mb-6">Find active batches and contact sellers.</p>

          <Card className="rounded-3xl mb-6 frost-card">
            <CardHeader>
              <CardTitle>Register as Buyer</CardTitle>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-3">
              <input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className="rounded-xl border border-border bg-transparent p-3" placeholder="Buyer name" />
              <input value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} className="rounded-xl border border-border bg-transparent p-3" placeholder="Buyer phone" />
              <input value={buyerLocation} onChange={(e) => setBuyerLocation(e.target.value)} className="rounded-xl border border-border bg-transparent p-3" placeholder="Location" />
              <input value={buyerMaterialAccepted} onChange={(e) => setBuyerMaterialAccepted(e.target.value)} className="rounded-xl border border-border bg-transparent p-3" placeholder="Materials accepted" />
              <input type="number" value={buyerPricePerTon} onChange={(e) => setBuyerPricePerTon(Number(e.target.value))} className="rounded-xl border border-border bg-transparent p-3" placeholder="Price per ton" />
              <Button onClick={registerBuyer} className="rounded-2xl">Register Buyer</Button>
              {regMessage && <p className="text-sm text-emerald-600 md:col-span-2">{regMessage}</p>}
            </CardContent>
          </Card>

          <Card className="rounded-3xl mb-6 frost-card">
            <CardHeader>
              <CardTitle>Search Listings</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-end gap-3">
              <div>
                <label className="text-sm font-medium">Location</label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Mysuru"
                  className="w-56 mt-1 rounded-xl border border-border bg-transparent p-3"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Category</label>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Concrete"
                  className="w-56 mt-1 rounded-xl border border-border bg-transparent p-3"
                />
              </div>
              <Button onClick={load} className="rounded-2xl">
                <Search className="w-4 h-4 mr-1" />
                Search
              </Button>
            </CardContent>
          </Card>

          {loading ? (
            <p className="text-muted-foreground">Loading listings...</p>
          ) : rows.length === 0 ? (
            <Card className="rounded-3xl frost-card"><CardContent className="p-6">No active listings match your filters.</CardContent></Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rows.map((r) => (
                <Card key={r.listing_id} className="rounded-3xl frost-card interactive-tilt">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold line-clamp-1">{r.title}</p>
                      <Badge>{r.primary_category}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">{r.location} • {r.quantity_tons} tons</p>
                    <p className="text-xl font-bold mt-2">₹{r.asking_price_inr.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">Seller: {r.seller_name}</p>
                    <Link href={`/marketplace/${r.listing_id}`}>
                      <Button className="w-full rounded-2xl mt-3 gradient-primary">
                        <UserRound className="w-4 h-4 mr-1" />
                        View & Contact
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <Card className="rounded-3xl frost-card mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Inbox className="w-5 h-5 text-primary" />
                My Inquiries ({inquiries.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {inquiries.length === 0 ? (
                <p className="text-sm text-muted-foreground">No inquiries sent yet.</p>
              ) : (
                <div className="space-y-3">
                  {inquiries.map((inq) => (
                    <div key={inq.inquiry_id} className="rounded-2xl border border-border p-4 bg-muted/40">
                      <p className="text-sm font-medium">{inq.message}</p>
                      <p className="text-xs text-muted-foreground mt-1">Listing: {inq.listing_id}</p>
                      <p className="text-xs text-muted-foreground mt-1">Sent: {new Date(inq.created_at).toLocaleString()}</p>
                      <p className="text-xs mt-2 text-emerald-600">{inq.response_message || 'Seller response pending'}</p>
                      {inq.response_contact_phone ? <p className="text-xs text-muted-foreground">Contact: {inq.response_contact_phone}</p> : null}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  )
}

