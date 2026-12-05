'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CheckCircle2, Clock3, Megaphone, Phone, Store, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { api, type MarketplaceInquiry, type MarketplaceListing } from '@/lib/api'
import { calculatePotentialPayout } from '@/lib/revenue'

const PHONE_KEY = 'technotsav.sellerPhone.v1'
const DEFAULT_PHONE = '+91-9000000000'

function setLocalStorageSafely(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // Non-critical preference save; ignore storage quota/unavailability.
  }
}

function formatInr(n: number) {
  try {
    return n.toLocaleString('en-IN')
  } catch {
    return String(n)
  }
}

export default function SellerListingsPage() {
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
      if (typeof window !== 'undefined') setLocalStorageSafely(PHONE_KEY, phone)
      const res = await api.getMarketplaceListings({ include_inactive: true, seller_phone: phone })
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
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(PHONE_KEY) : null
    if (raw) setPhone(raw)
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const activeCount = useMemo(() => rows.filter((r) => r.status === 'active').length, [rows])
  const soldCount = useMemo(() => rows.filter((r) => r.status === 'sold').length, [rows])

  const revenueStats = useMemo(() => {
    const sold = rows.filter((r) => r.status === 'sold')
    const gross = sold.reduce((sum, listing) => sum + Number(listing.asking_price_inr || 0), 0)
    const feeTotal = sold.reduce((sum, listing) => {
      const breakdown = calculatePotentialPayout({
        askingPriceInr: Number(listing.asking_price_inr || 0),
        primaryCategory: listing.primary_category,
      })
      return sum + breakdown.totalFees
    }, 0)

    return { gross, feeTotal, net: Math.max(0, gross - feeTotal) }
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
      const res = await api.boostMarketplaceListing(listingId, { days: 7, fee_inr: 499, plan: 'starter' })
      setBoostMessage(
        `Boosted till ${new Date(res.boost_expires_at).toLocaleString()} (₹${formatInr(res.boost_fee_inr)})`
      )
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to boost listing')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-heading">Listings</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage listings and inquiries with a more conversational, focused layout.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Link href="/marketplace/new" className="hidden sm:block">
            <Button variant="outline">Create listing</Button>
          </Link>
          <Link href="/marketplace">
            <Button>Open marketplace</Button>
          </Link>
        </div>
      </div>

      <Card className="frost-card">
        <CardHeader>
          <CardTitle>Seller identity</CardTitle>
          <CardDescription>Use your phone to load listings fast.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col md:flex-row md:items-end gap-3">
          <div className="flex-1">
            <label className="text-sm font-semibold">Seller phone</label>
            <div className="relative mt-2">
              <Phone className="h-4 w-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                className="w-full h-10 input-soft pl-9 pr-3 text-sm"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>
          <Button variant="outline" onClick={load} disabled={loading}>
            {loading ? 'Loading…' : 'Refresh'}
          </Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="frost-card">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Total listings</p>
            <p className="text-2xl font-bold mt-2">{rows.length}</p>
          </CardContent>
        </Card>
        <Card className="frost-card">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Active</p>
            <p className="text-2xl font-bold mt-2">{activeCount}</p>
          </CardContent>
        </Card>
        <Card className="frost-card">
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">Sold</p>
            <p className="text-2xl font-bold mt-2">{soldCount}</p>
          </CardContent>
        </Card>
        <Card className="frost-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Estimated net</p>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold mt-2">₹{formatInr(revenueStats.net)}</p>
            <p className="text-xs text-muted-foreground mt-1">Gross: ₹{formatInr(revenueStats.gross)} • Fees: ₹{formatInr(revenueStats.feeTotal)}</p>
          </CardContent>
        </Card>
      </div>

      {error ? (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-sm">{error}</div>
      ) : null}
      {boostMessage ? (
        <div className="rounded-2xl border border-secondary/20 bg-secondary/10 p-4 text-sm">{boostMessage}</div>
      ) : null}

      <Card className="frost-card">
        <CardHeader>
          <CardTitle>Listings</CardTitle>
          <CardDescription>Scan, update status, and boost.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading listings…</p>
          ) : rows.length === 0 ? (
            <div className="rounded-2xl border border-border bg-muted/30 p-5">
              <p className="text-sm font-semibold">No listings</p>
              <p className="text-xs text-muted-foreground mt-1">Create a listing after batch analysis to minimize typing.</p>
              <Link href="/dashboard/new-batch" className="inline-block mt-3">
                <Button>Create a batch</Button>
              </Link>
            </div>
          ) : (
            rows.map((r) => (
              <div key={r.listing_id} className="rounded-3xl border border-border bg-card/60 p-4">
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Store className="h-4 w-4 text-primary" />
                      <p className="text-sm font-semibold truncate">{r.title}</p>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {r.location} • {r.quantity_tons} tons • ₹{formatInr(Number(r.asking_price_inr || 0))}
                    </p>
                    {r.is_boosted ? (
                      <p className="text-xs text-muted-foreground mt-1">
                        Sponsored till {r.boost_expires_at ? new Date(r.boost_expires_at).toLocaleString() : 'n/a'}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge variant={r.status === 'sold' ? 'secondary' : 'default'}>{r.status}</Badge>
                    <Link href={`/marketplace/${r.listing_id}`}>
                      <Button size="sm" variant="outline">
                        <Clock3 className="h-4 w-4 mr-2" />
                        View
                      </Button>
                    </Link>
                    {r.status !== 'sold' ? (
                      <Button size="sm" onClick={() => markSold(r.listing_id)}>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Mark sold
                      </Button>
                    ) : null}
                    {r.status === 'active' && !r.is_boosted ? (
                      <Button size="sm" variant="outline" onClick={() => boostListing(r.listing_id)}>
                        <Megaphone className="h-4 w-4 mr-2" />
                        Boost
                      </Button>
                    ) : null}
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="frost-card">
        <CardHeader>
          <CardTitle>Buyer inquiries</CardTitle>
          <CardDescription>Recent inbound buyer messages.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {inquiries.length === 0 ? (
            <p className="text-sm text-muted-foreground">No inquiries yet.</p>
          ) : (
            inquiries.slice(0, 20).map((inq) => (
              <div key={inq.inquiry_id} className="rounded-2xl border border-border p-4 bg-muted/30">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{inq.buyer_name} • {inq.buyer_phone}</p>
                  <Badge variant="outline">{new Date(inq.created_at).toLocaleString()}</Badge>
                </div>
                <p className="text-sm mt-2">{inq.message}</p>
                <p className="text-xs text-muted-foreground mt-2">Listing: {inq.listing_id}</p>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
