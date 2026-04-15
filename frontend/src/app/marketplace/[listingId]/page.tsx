'use client'

// Updated for final realistic MVP - Caveat fixes applied
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { Recycle, MessageCircle, BadgeCheck, Megaphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { api, MarketplaceListing } from '@/lib/api'

export default function MarketplaceDetailPage() {
  const params = useParams<{ listingId: string }>()
  const [listing, setListing] = useState<MarketplaceListing | null>(null)
  const [loading, setLoading] = useState(true)
  const [buyerName, setBuyerName] = useState('Buyer')
  const [buyerPhone, setBuyerPhone] = useState('+91-9000000001')
  const [message, setMessage] = useState('Interested in this batch. Please share pickup details.')
  const [status, setStatus] = useState<string | null>(null)
  const [sendError, setSendError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [dppId, setDppId] = useState<string | null>(null)
  const [dppVerify, setDppVerify] = useState<{ verified: boolean; tx_hash?: string } | null>(null)

  useEffect(() => {
    const load = async () => {
      try {
        const row = await api.getMarketplaceListing(params.listingId)
        setListing(row)
        if (row.dpp_enabled) {
          try {
            const dpp = await api.getDppByBatch(row.batch_id)
            setDppId(dpp.dpp_id)
            const verify = await api.verifyDpp(dpp.dpp_id)
            setDppVerify({ verified: verify.verified, tx_hash: verify.tx_hash })
          } catch {
            setDppId(null)
            setDppVerify(null)
          }
        }
      } finally {
        setLoading(false)
      }
    }
    if (params?.listingId) load()
  }, [params])

  const sendInquiry = async () => {
    if (!listing) return
    setSendError(null)
    setStatus(null)
    if (!buyerName.trim() || !buyerPhone.trim() || !message.trim()) {
      setSendError('Please fill name, phone, and message.')
      return
    }
    setSending(true)
    try {
      const res = await api.createMarketplaceInquiry(listing.listing_id, {
        buyer_name: buyerName.trim(),
        buyer_phone: buyerPhone.trim(),
        message: message.trim(),
      })
      setStatus(`Inquiry sent (${res.inquiry_id}). Seller contact: ${res.contact_phone}`)
    } catch (e) {
      setSendError(e instanceof Error ? e.message : 'Failed to send inquiry')
    } finally {
      setSending(false)
    }
  }

  if (loading) return <div className="min-h-screen gradient-bg p-6">Loading...</div>
  if (!listing) return <div className="min-h-screen gradient-bg p-6">Listing not found.</div>

  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/marketplace" className="font-bold flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            Marketplace
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-5xl mx-auto pt-24 pb-12 px-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="rounded-3xl mb-6 frost-card">
            <CardHeader>
              <CardTitle>{listing.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-muted-foreground">{listing.description}</p>
              <div className="flex gap-2 flex-wrap">
                <Badge>{listing.primary_category}</Badge>
                <Badge variant="secondary">{listing.subcategory}</Badge>
                <Badge variant="outline">{listing.quantity_tons} tons</Badge>
                <Badge
                  variant="outline"
                  className={
                    listing.verification_status === 'verified'
                      ? 'border-emerald-500/40 text-emerald-600'
                      : listing.verification_status === 'rejected'
                        ? 'border-red-500/40 text-red-600'
                        : 'border-amber-500/40 text-amber-600'
                  }
                >
                  Verification: {listing.verification_status}
                </Badge>
              </div>
              <p>Location: {listing.location}</p>
              <p className="text-2xl font-bold">₹{listing.asking_price_inr.toLocaleString()}</p>
              <p className="text-xs text-muted-foreground">Suggested by system: ₹{listing.suggested_price_inr.toLocaleString()}</p>
              {listing.is_boosted && (
                <div className="rounded-xl p-3 bg-amber-500/10 border border-amber-500/20 text-sm">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                    <Megaphone className="w-4 h-4" />
                    Sponsored Listing
                  </span>
                  {listing.boost_expires_at ? ` • Active till ${new Date(listing.boost_expires_at).toLocaleString()}` : ''}
                </div>
              )}
              {listing.dpp_enabled && (
                <div className="rounded-xl p-3 bg-blue-500/10 border border-blue-500/20 text-sm">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <BadgeCheck className="w-4 h-4" />
                    DPP enabled
                  </span>
                  {dppId ? ` • ${dppId}` : ''}.
                  {dppVerify?.tx_hash ? (
                    <span className="block text-xs mt-1 text-muted-foreground break-all">
                      Chain TX: {dppVerify.tx_hash} ({dppVerify.verified ? 'verified' : 'unverified'})
                    </span>
                  ) : null}
                </div>
              )}
              {listing.compliance_mode && listing.blockchain_hash && (
                <div className="rounded-xl p-3 bg-emerald-500/10 border border-emerald-500/20 text-xs break-all">
                  Blockchain hash: {listing.blockchain_hash}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="rounded-3xl frost-card">
            <CardHeader>
              <CardTitle>Send Inquiry</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className="w-full input-soft p-3 bg-transparent" placeholder="Your name" />
              <input value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} className="w-full input-soft p-3 bg-transparent" placeholder="Phone" />
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} className="w-full input-soft p-3 bg-transparent min-h-24" />
              <Button className="rounded-2xl" onClick={sendInquiry} disabled={sending}>
                <MessageCircle className="w-4 h-4 mr-1" />
                {sending ? 'Sending...' : 'Send Inquiry'}
              </Button>
              {sendError && <p className="text-sm text-red-500">{sendError}</p>}
              {status && <p className="text-sm text-emerald-600 dark:text-emerald-400">{status}</p>}
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  )
}

