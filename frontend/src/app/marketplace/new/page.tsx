'use client'

// Updated for final realistic MVP - Caveat fixes applied
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Recycle, Store, Wallet, BadgeCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { api, PrimaryCategory } from '@/lib/api'

type Draft = {
  batchRecord: any
  payload: any
  decision: any
  dpp_enabled: boolean
  marketplace_enabled: boolean
}

export default function NewMarketplaceListingPage() {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [sellerName, setSellerName] = useState('Site Contractor')
  const [sellerPhone, setSellerPhone] = useState('+91-9000000000')
  const [askingPrice, setAskingPrice] = useState<number>(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dppStatus, setDppStatus] = useState<string | null>(null)
  const [boostNow, setBoostNow] = useState(false)

  useEffect(() => {
    const raw = sessionStorage.getItem('marketplaceDraft')
    if (!raw) return
    const parsed: Draft = JSON.parse(raw)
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

  const submit = async () => {
    if (!draft) return
    setLoading(true)
    setError(null)
    try {
      const p = draft.payload
      const listing = await api.createMarketplaceListing({
        batch_id: draft.batchRecord.batch_id,
        title,
        description,
        primary_category: p.primary_category as PrimaryCategory,
        subcategory: p.subcategory,
        quantity_tons: Number(p.quantity_tons),
        location: p.location,
        seller_name: sellerName,
        seller_phone: sellerPhone,
        asking_price_inr: askingPrice,
        suggested_price_inr: suggestedPrice,
        compliance_mode: !!draft.batchRecord.compliance_mode,
        dpp_enabled: !!draft.dpp_enabled,
        blockchain_hash: draft.batchRecord.blockchain_hash,
      })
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
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create listing')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="font-bold flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            RECLAIM-X
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-4xl mx-auto pt-24 pb-12 px-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black mb-2">Create Marketplace Listing</h1>
          <p className="text-muted-foreground mb-6">OLX mode for selling this batch to buyers.</p>

          {error && <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-sm">{error}</div>}
          {dppStatus && <div className="mb-4 p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-sm">{dppStatus}</div>}

          <Card className="rounded-3xl frost-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="w-5 h-5 text-primary" />
                Listing Form
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Title</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full mt-1 rounded-xl border border-border bg-transparent p-3" />
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full mt-1 rounded-xl border border-border bg-transparent p-3 min-h-28" />
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Seller Name</label>
                  <input value={sellerName} onChange={(e) => setSellerName(e.target.value)} className="w-full mt-1 rounded-xl border border-border bg-transparent p-3" />
                </div>
                <div>
                  <label className="text-sm font-medium">Seller Phone</label>
                  <input value={sellerPhone} onChange={(e) => setSellerPhone(e.target.value)} className="w-full mt-1 rounded-xl border border-border bg-transparent p-3" />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Suggested Price (₹)</label>
                  <div className="relative">
                    <Wallet className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input disabled value={suggestedPrice} className="w-full mt-1 rounded-xl border border-border bg-muted p-3 pl-9" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium">Asking Price (₹)</label>
                  <input
                    type="number"
                    value={askingPrice}
                    onChange={(e) => setAskingPrice(Number(e.target.value))}
                    className="w-full mt-1 rounded-xl border border-border bg-transparent p-3"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Boost listing as Sponsored Ad</p>
                    <p className="text-xs text-muted-foreground">Mock ad plan: ₹499 for 7 days, appears on top in marketplace.</p>
                  </div>
                  <button
                    onClick={() => setBoostNow((v) => !v)}
                    className={`relative w-12 h-7 rounded-full transition-colors ${boostNow ? 'bg-amber-500' : 'bg-muted'}`}
                    type="button"
                  >
                    <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${boostNow ? 'translate-x-5' : ''}`} />
                  </button>
                </div>
              </div>

              <div className="flex gap-3">
                <Link href="/analysis">
                  <Button variant="outline" className="rounded-2xl">Back</Button>
                </Link>
                <Button onClick={submit} disabled={loading} className="rounded-2xl">
                  <BadgeCheck className="w-4 h-4 mr-1" />
                  {loading ? 'Publishing...' : 'Publish Listing'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  )
}

