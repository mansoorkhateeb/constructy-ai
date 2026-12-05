'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Archive, IndianRupee, Package, PlusCircle, Store, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { api, type MarketplaceListing } from '@/lib/api'
import { archiveBatch, getStoredBatches, linkListing, type StoredBatch } from '@/lib/batch-store'

const SELLER_PHONE_KEY = 'technotsav.sellerPhone.v1'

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

export default function DashboardOverviewPage() {
  const [batches, setBatches] = useState<StoredBatch[]>([])
  const [sellerPhone, setSellerPhone] = useState('+91-9000000000')
  const [marketListings, setMarketListings] = useState<MarketplaceListing[]>([])
  const [loadingMarket, setLoadingMarket] = useState(false)
  const [marketError, setMarketError] = useState<string | null>(null)
  const [quickListLoadingId, setQuickListLoadingId] = useState<string | null>(null)

  const refreshBatches = () => setBatches(getStoredBatches())

  useEffect(() => {
    refreshBatches()
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(SELLER_PHONE_KEY) : null
    if (raw) setSellerPhone(raw)
  }, [])

  const activeBatches = useMemo(() => batches.filter((b) => b.status !== 'archived'), [batches])
  const pastBatches = useMemo(() => batches.filter((b) => b.status === 'archived'), [batches])

  const activeTons = useMemo(
    () => activeBatches.reduce((sum, b) => sum + Number(b?.payload?.quantity_tons ?? 0), 0),
    [activeBatches]
  )

  const activeValue = useMemo(
    () => activeBatches.reduce((sum, b) => sum + Number(b?.decision?.economic_value_inr ?? 0), 0),
    [activeBatches]
  )

  const marketActiveCount = useMemo(
    () => marketListings.filter((l) => l.status === 'active').length,
    [marketListings]
  )

  const marketSoldCount = useMemo(
    () => marketListings.filter((l) => l.status === 'sold').length,
    [marketListings]
  )

  const loadMarketplace = async () => {
    setLoadingMarket(true)
    setMarketError(null)
    try {
      if (typeof window !== 'undefined') setLocalStorageSafely(SELLER_PHONE_KEY, sellerPhone)
      const res = await api.getMarketplaceListings({ include_inactive: true, seller_phone: sellerPhone })
      setMarketListings(res.listings)
    } catch (e) {
      setMarketError(e instanceof Error ? e.message : 'Failed to load marketplace stats')
    } finally {
      setLoadingMarket(false)
    }
  }

  const quickListBatch = async (batch: StoredBatch) => {
    if (!batch?.batchRecord || !batch?.payload || !batch?.decision) return
    setQuickListLoadingId(batch.batch_id)
    setMarketError(null)
    try {
      const p = batch.payload
      const d = batch.decision
      const listing = await api.createMarketplaceListing({
        batch_id: batch.batch_id,
        title: `${String(p?.primary_category ?? 'Material')} ${String(p?.subcategory ?? '')} - ${Number(p?.quantity_tons ?? 0)} tons`,
        description: `Batch ${batch.batch_id}. ${String(p?.primary_category ?? 'Material')} (${String(p?.subcategory ?? '')}), ${Number(p?.quantity_tons ?? 0)} tons at ${String(p?.location ?? 'Unknown')}.`,
        primary_category: p.primary_category,
        subcategory: String(p?.subcategory ?? 'Unknown'),
        quantity_tons: Number(p?.quantity_tons ?? 0),
        location: String(p?.location ?? 'Mysuru'),
        seller_name: 'Site Contractor',
        seller_phone: sellerPhone.trim() || '+91-9000000000',
        asking_price_inr: Number(d?.economic_value_inr ?? 0),
        suggested_price_inr: Number(d?.economic_value_inr ?? 0),
        compliance_mode: Boolean(batch?.batchRecord?.compliance_mode),
        dpp_enabled: Boolean(batch?.batchRecord?.compliance_mode),
        blockchain_hash: batch?.batchRecord?.blockchain_hash,
        photo_url: p?.photo_data_url,
        verification_status: batch?.batchRecord?.verification_status,
      })
      linkListing(batch.batch_id, listing.listing_id)
      refreshBatches()
      await loadMarketplace()
      window.location.href = `/marketplace/${listing.listing_id}`
    } catch (e) {
      setMarketError(e instanceof Error ? e.message : 'Failed to publish listing')
    } finally {
      setQuickListLoadingId(null)
    }
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight title-section">Overview</h1>
          <p className="text-sm body-soft mt-1.5 max-w-2xl">Your personal command center for batches, value, and live market movement.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <Link href="/dashboard/new-batch">
            <Button className="w-full sm:w-auto">
              <PlusCircle className="h-4 w-4 mr-2" />
              Create batch
            </Button>
          </Link>
          <Link href="/marketplace" className="hidden sm:block">
            <Button variant="outline">Open marketplace</Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4.5">
        <Card className="frost-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Active batches</p>
              <Package className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold mt-2">{activeBatches.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Past: {pastBatches.length}</p>
          </CardContent>
        </Card>
        <Card className="frost-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Active tons</p>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold mt-2">{activeTons.toFixed(1)} t</p>
            <p className="text-xs text-muted-foreground mt-1">Across active batches</p>
          </CardContent>
        </Card>
        <Card className="frost-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Est. value saved</p>
              <IndianRupee className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold mt-2">₹{formatInr(activeValue)}</p>
            <p className="text-xs text-muted-foreground mt-1">From decision engine</p>
          </CardContent>
        </Card>
        <Card className="frost-card">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Marketplace</p>
              <Store className="h-4 w-4 text-muted-foreground" />
            </div>
            <p className="text-2xl font-bold mt-2">{marketActiveCount} active</p>
            <p className="text-xs text-muted-foreground mt-1">{marketSoldCount} sold</p>
          </CardContent>
        </Card>
      </div>

      <Card className="frost-card">
        <CardHeader className="pb-3">
          <CardTitle className="title-section text-xl">Seller profile</CardTitle>
          <CardDescription>Used to pull marketplace sales stats quickly.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col md:flex-row md:items-end gap-3">
          <div className="flex-1">
            <label className="text-sm font-semibold">Seller phone</label>
              <input
                className="mt-2 w-full h-10 input-soft px-3 text-sm"
                value={sellerPhone}
                onChange={(e) => setSellerPhone(e.target.value)}
                placeholder="+91-..."
              />
          </div>
          <Button variant="outline" onClick={loadMarketplace} disabled={loadingMarket}>
            {loadingMarket ? 'Loading…' : 'Refresh marketplace'}
          </Button>
          <Link href="/dashboard/seller">
            <Button>
              Open listings
              <ArrowUpRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </CardContent>
        {marketError ? (
          <div className="px-6 pb-6 text-sm text-red-600 dark:text-red-400">{marketError}</div>
        ) : null}
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card className="frost-card">
          <CardHeader>
            <CardTitle className="title-section text-xl">Current active batches</CardTitle>
            <CardDescription>Fast actions: list, archive, and reuse photo/AI fields.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeBatches.length === 0 ? (
              <div className="rounded-2xl border border-border bg-muted/30 p-5">
                <p className="text-sm font-semibold">No batches yet</p>
                <p className="text-xs text-muted-foreground mt-1">Create your first batch to start tracking value and listings.</p>
                <Link href="/dashboard/new-batch" className="inline-block mt-3">
                  <Button>
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create batch
                  </Button>
                </Link>
              </div>
            ) : (
              activeBatches.map((b) => (
                <div key={b.batch_id} className="rounded-3xl border border-border bg-card/60 p-4">
                  <div className="flex gap-3">
                    {b?.payload?.photo_data_url ? (
                      <img
                        src={String(b.payload.photo_data_url)}
                        alt="Batch photo"
                        className="h-12 w-12 rounded-xl object-cover border border-border"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-xl bg-muted border border-border" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">
                            {String(b?.payload?.primary_category ?? 'Batch')} • {String(b?.payload?.subcategory ?? '')}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {b.batch_id} • {Number(b?.payload?.quantity_tons ?? 0)} t • {String(b?.payload?.location ?? '')}
                          </p>
                        </div>
                        <Badge variant={b.linked_listing_id ? 'secondary' : 'outline'}>
                          {b.linked_listing_id ? 'Listed' : 'Unlisted'}
                        </Badge>
                      </div>
                       <div className="flex flex-wrap gap-2 mt-3">
                         <Button
                           variant="outline"
                           size="sm"
                          onClick={() => {
                            archiveBatch(b.batch_id)
                            refreshBatches()
                          }}
                        >
                          <Archive className="h-4 w-4 mr-2" />
                           Archive
                         </Button>
                         {!b.linked_listing_id ? (
                           <Button
                             size="sm"
                             onClick={() => quickListBatch(b)}
                             disabled={quickListLoadingId === b.batch_id}
                           >
                             {quickListLoadingId === b.batch_id ? 'Publishing…' : 'List on marketplace'}
                           </Button>
                         ) : null}
                         <Link href="/analysis" className="inline-flex">
                           <Button variant="ghost" size="sm">Open analysis</Button>
                         </Link>
                         <Link href="/compliance" className="inline-flex">
                           <Button variant="ghost" size="sm">Export to CPCB</Button>
                         </Link>
                       </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="frost-card">
          <CardHeader>
            <CardTitle className="title-section text-xl">Past batches</CardTitle>
            <CardDescription>Archived batches stay here for reference.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {pastBatches.length === 0 ? (
              <p className="text-sm text-muted-foreground">No past batches yet.</p>
            ) : (
              pastBatches.slice(0, 10).map((b) => (
                <div key={b.batch_id} className="flex items-center justify-between rounded-xl border border-border p-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{String(b?.payload?.primary_category ?? 'Batch')} • {String(b?.payload?.subcategory ?? '')}</p>
                    <p className="text-xs text-muted-foreground truncate">{b.batch_id}</p>
                  </div>
                  <Badge variant="outline">Archived</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

