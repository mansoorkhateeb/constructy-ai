'use client'

// Updated for final realistic MVP - Caveat fixes applied
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Store, CheckCircle2, Clock3, Recycle, Sparkles, Inbox, Megaphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { api, MarketplaceInquiry, MarketplaceListing } from '@/lib/api'
import { calculatePotentialPayout, revenueModel } from '@/lib/revenue'

const DEFAULT_PHONE = '+91-9000000000'

export default function SellerDashboardPage() {
  const [phone, setPhone] = useState(DEFAULT_PHONE)
  const [rows, setRows] = useState<MarketplaceListing[]>([])
  const [inquiries, setInquiries] = useState<MarketplaceInquiry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [boostMessage, setBoostMessage] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getMarketplaceListings({
        include_inactive: true,
        seller_phone: phone,
      })
      setRows(res.listings)
      const inq = await api.getMarketplaceInquiries({ seller_phone: phone })
      setInquiries(inq.inquiries)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load seller listings')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const activeCount = useMemo(() => rows.filter((r) => r.status === 'active').length, [rows])
  const soldCount = useMemo(() => rows.filter((r) => r.status === 'sold').length, [rows])
  const revenueStats = useMemo(() => {
    const soldListings = rows.filter((r) => r.status === 'sold')
    const gross = soldListings.reduce((sum, listing) => sum + Number(listing.asking_price_inr || 0), 0)
    const feeTotal = soldListings.reduce((sum, listing) => {
      const breakdown = calculatePotentialPayout({
        askingPriceInr: Number(listing.asking_price_inr || 0),
        primaryCategory: listing.primary_category,
      })
      return sum + breakdown.totalFees
    }, 0)
    return {
      gross,
      feeTotal,
      net: Math.max(0, gross - feeTotal),
    }
  }, [rows])

  const markSold = async (listingId: string) => {
    try {
      await api.markMarketplaceListingSold(listingId)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to mark sold')
    }
  }

  const boostListing = async (listingId: string) => {
    try {
      const res = await api.boostMarketplaceListing(listingId, {
        days: 7,
        fee_inr: 499,
        plan: 'starter',
      })
      setBoostMessage(`Listing ${res.listing_id} boosted till ${new Date(res.boost_expires_at).toLocaleString()} (₹${res.boost_fee_inr})`)
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to boost listing')
    }
  }

  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/dashboard" className="font-bold flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            RECLAIM-X Seller
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-6xl mx-auto pt-24 pb-12 px-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-2 mb-2">
            <Badge className="bg-primary/20 text-primary border-primary/30">
              <Sparkles className="w-3 h-3 mr-1" />
              Seller Console
            </Badge>
          </div>
          <h1 className="text-3xl font-black mb-2">Seller Dashboard</h1>
          <p className="text-muted-foreground mb-6">Manage your marketplace listings and mark completed sales.</p>
          <Card className="rounded-3xl mb-6 frost-card border-emerald-500/30">
            <CardContent className="p-5">
              <p className="text-sm font-semibold mb-1">Business Revenue Model</p>
              <p className="text-xs text-muted-foreground">
                Convenience fee: <strong>{revenueModel.convenienceFeePercent}%</strong> per batch (max ₹{revenueModel.convenienceFeeCapInr.toLocaleString()}).
                {' '}B2B seller commission: minimum {revenueModel.minimumB2bCommissionPercent}%, category-based.
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Concrete 5% • Bricks-Masonry 5.5% • Wood 6% • Mixed 7% • Other 8%
              </p>
            </CardContent>
          </Card>

          <Card className="rounded-3xl mb-6 frost-card">
            <CardHeader>
              <CardTitle>Seller Filters</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-end gap-3">
              <div>
                <label className="text-sm font-medium">Seller Phone</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-64 mt-1 rounded-xl border border-border bg-transparent p-3"
                />
              </div>
              <Button onClick={load} className="rounded-2xl">Load Listings</Button>
              <Link href="/marketplace/new">
                <Button variant="outline" className="rounded-2xl">Create Listing</Button>
              </Link>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
            <Card className="rounded-3xl frost-card"><CardContent className="p-5"><p className="text-sm text-muted-foreground">Total</p><p className="text-2xl font-bold">{rows.length}</p></CardContent></Card>
            <Card className="rounded-3xl frost-card"><CardContent className="p-5"><p className="text-sm text-muted-foreground">Active</p><p className="text-2xl font-bold text-blue-600">{activeCount}</p></CardContent></Card>
            <Card className="rounded-3xl frost-card"><CardContent className="p-5"><p className="text-sm text-muted-foreground">Sold</p><p className="text-2xl font-bold text-emerald-600">{soldCount}</p></CardContent></Card>
            <Card className="rounded-3xl frost-card"><CardContent className="p-5"><p className="text-sm text-muted-foreground">Gross Sold ₹</p><p className="text-2xl font-bold">{revenueStats.gross.toLocaleString()}</p></CardContent></Card>
            <Card className="rounded-3xl frost-card"><CardContent className="p-5"><p className="text-sm text-muted-foreground">Outcome Fees ₹</p><p className="text-2xl font-bold text-amber-500">{revenueStats.feeTotal.toLocaleString()}</p></CardContent></Card>
            <Card className="rounded-3xl frost-card"><CardContent className="p-5"><p className="text-sm text-muted-foreground">Estimated Net ₹</p><p className="text-2xl font-bold text-emerald-500">{revenueStats.net.toLocaleString()}</p></CardContent></Card>
          </div>

          {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm">{error}</div>}
          {boostMessage && <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-sm">{boostMessage}</div>}

          {loading ? (
            <p className="text-muted-foreground">Loading seller listings...</p>
          ) : rows.length === 0 ? (
            <Card className="rounded-3xl frost-card"><CardContent className="p-6">No listings found for this seller.</CardContent></Card>
          ) : (
            <div className="space-y-3">
              {rows.map((r) => (
                <Card key={r.listing_id} className="rounded-3xl frost-card interactive-tilt">
                  <CardContent className="p-5 flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Store className="w-4 h-4 text-primary" />
                        <p className="font-semibold">{r.title}</p>
                      </div>
                      <p className="text-sm text-muted-foreground">{r.location} • {r.quantity_tons} tons • ₹{r.asking_price_inr.toLocaleString()}</p>
                      {r.is_boosted && (
                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                          Sponsored till {r.boost_expires_at ? new Date(r.boost_expires_at).toLocaleString() : 'n/a'}
                        </p>
                      )}
                    </div>
                    <Badge variant={r.status === 'sold' ? 'secondary' : 'default'}>{r.status}</Badge>
                    <div className="flex gap-2">
                      <Link href={`/marketplace/${r.listing_id}`}>
                        <Button variant="outline" className="rounded-xl">
                          <Clock3 className="w-4 h-4 mr-1" />
                          View
                        </Button>
                      </Link>
                      {r.status !== 'sold' && (
                        <Button className="rounded-xl gradient-primary" onClick={() => markSold(r.listing_id)}>
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          Mark as Sold
                        </Button>
                      )}
                      {r.status === 'active' && !r.is_boosted && (
                        <Button variant="outline" className="rounded-xl" onClick={() => boostListing(r.listing_id)}>
                          <Megaphone className="w-4 h-4 mr-1" />
                          Boost (₹499)
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <Card className="rounded-3xl frost-card mt-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Inbox className="w-5 h-5 text-primary" />
                Buyer Inquiries ({inquiries.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {inquiries.length === 0 ? (
                <p className="text-sm text-muted-foreground">No inquiries yet. Buyers will appear here after they click Send Inquiry.</p>
              ) : (
                <div className="space-y-3">
                  {inquiries.map((inq) => (
                    <div key={inq.inquiry_id} className="rounded-2xl border border-border p-4 bg-muted/40">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold text-sm">{inq.buyer_name} • {inq.buyer_phone}</p>
                        <Badge variant="secondary">{new Date(inq.created_at).toLocaleString()}</Badge>
                      </div>
                      <p className="text-sm mt-2">{inq.message}</p>
                      <p className="text-xs text-muted-foreground mt-2">Listing: {inq.listing_id}</p>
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

