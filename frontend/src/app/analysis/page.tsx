'use client'

// Updated for final realistic MVP - Caveat fixes applied
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Recycle,
  Sparkles,
  Loader2,
  Phone,
  QrCode,
  ShieldCheck,
  FileUp,
  IndianRupee,
  Orbit,
  Rocket,
  FileBadge2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { api } from '@/lib/api'
import type { CPCBDetails } from '@/lib/api'
import { upsertStoredBatch } from '@/lib/batch-store'

type BatchPayload = {
  primary_category: 'Concrete' | 'Metal' | 'Bricks-Masonry' | 'Wood' | 'Mixed' | 'Other'
  subcategory: string
  metal_presence: 'Low' | 'Medium' | 'High'
  contamination: 'Low' | 'Medium' | 'High'
  quantity_tons: number
  location: string
  compliance_mode: boolean
  cpcb_details?: CPCBDetails
  photo?: string | null
  photo_data_url?: string | null
  photo_name?: string
}

export default function AnalysisPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [payload, setPayload] = useState<BatchPayload | null>(null)
  const [decision, setDecision] = useState<any>(null)
  const [buyers, setBuyers] = useState<any[]>([])
  const [batchRecord, setBatchRecord] = useState<any>(null)
  const [enableDpp, setEnableDpp] = useState(false)
  const [enableMarketplace, setEnableMarketplace] = useState(false)
  const [manifestStatus, setManifestStatus] = useState<string | null>(null)

  const setSessionJsonSafely = (key: string, value: unknown) => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Avoid blocking UX if browser storage quota is exhausted.
    }
  }

  useEffect(() => {
    const run = async () => {
      try {
        const precomputedRaw = sessionStorage.getItem('technotsav.lastBatchResult.v1')
        if (precomputedRaw) {
          const precomputed = JSON.parse(precomputedRaw)
          setPayload(precomputed.payload ?? null)
          setDecision(precomputed.decision ?? null)
          setBuyers(precomputed.nearby_buyers ?? [])
          setBatchRecord(precomputed.batchRecord ?? null)
          if (precomputed.batchRecord?.batch_id) {
            upsertStoredBatch({
              batch_id: precomputed.batchRecord.batch_id,
              created_at: new Date().toISOString(),
              status: 'active',
              payload: precomputed.payload,
              decision: precomputed.decision,
              batchRecord: precomputed.batchRecord,
            })
          }
          setLoading(false)
          return
        }

        const raw = sessionStorage.getItem('newBatchPayload')
        if (!raw) {
          setError('No batch data found. Please start from Dashboard.')
          return
        }
        const parsed: BatchPayload = JSON.parse(raw)
        setPayload(parsed)

        const decideRes = await api.decide({
          primary_category: parsed.primary_category,
          subcategory: parsed.subcategory,
          metal_presence: parsed.metal_presence,
          contamination: parsed.contamination,
          quantity_tons: parsed.quantity_tons,
        })
        setDecision(decideRes.decision)
        setBuyers(decideRes.nearby_buyers ?? [])

        const batchRes = await api.createBatch({
          primary_category: parsed.primary_category,
          subcategory: parsed.subcategory,
          metal_presence: parsed.metal_presence,
          contamination: parsed.contamination,
          quantity_tons: parsed.quantity_tons,
          location: parsed.location,
          compliance_mode: parsed.compliance_mode,
          cpcb_details: parsed.compliance_mode ? parsed.cpcb_details : undefined,
        })
        setBatchRecord(batchRes)

        upsertStoredBatch({
          batch_id: batchRes.batch_id,
          created_at: new Date().toISOString(),
          status: 'active',
          payload: parsed,
          decision: decideRes.decision,
          batchRecord: batchRes,
        })
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Unable to generate results')
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [])

  const qrText = useMemo(() => {
    if (!batchRecord?.qr_data) return ''
    return batchRecord.qr_data
  }, [batchRecord])

  const qrImageUrl = useMemo(() => {
    if (!qrText) return ''
    return `https://quickchart.io/qr?size=280&text=${encodeURIComponent(qrText)}`
  }, [qrText])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary mx-auto mb-3" />
          <p className="font-medium">Preparing batch result…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            RECLAIM-X
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-6xl mx-auto pt-24 pb-12 px-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-6">
            <div className="flex items-center gap-2 text-primary mb-2">
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-medium">Final realistic decision</span>
            </div>
            <h1 className="text-3xl font-bold font-heading">Batch Results</h1>
            <p className="text-muted-foreground">
              Recommendation grounded in your inputs, now presented for faster confident action.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm">
              {error}
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            <Card className="rounded-3xl frost-card interactive-tilt">
              <CardHeader>
                <CardTitle>Decision Card</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Badge className="bg-primary text-primary-foreground">{decision?.action ?? 'Pending'}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {payload?.primary_category} • {payload?.subcategory}
                  </span>
                </div>
                <p className="text-sm">{decision?.reasoning}</p>
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/20 p-4">
                  <p className="text-xs text-muted-foreground">Estimated Value Saved</p>
                  <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center">
                    <IndianRupee className="w-5 h-5 mr-1" />
                    {Number(decision?.economic_value_inr ?? 0).toLocaleString()}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl frost-card interactive-tilt">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-primary" />
                  Batch QR Payload
                </CardTitle>
              </CardHeader>
              <CardContent>
                {qrImageUrl ? (
                  <div className="mb-4 flex justify-center">
                    <img
                      src={qrImageUrl}
                      alt="Batch QR code"
                      className="w-52 h-52 rounded-xl border border-border bg-white p-2"
                    />
                  </div>
                ) : null}
                <pre className="text-xs bg-muted p-3 rounded-xl overflow-auto whitespace-pre-wrap break-all">
                  {qrText || 'QR payload not available'}
                </pre>
                {batchRecord?.dpp_verify_url ? (
                  <a href={batchRecord.dpp_verify_url} className="inline-flex mt-3 text-sm text-primary hover:underline">
                    Open verification page
                  </a>
                ) : null}
                {batchRecord?.compliance_mode && (
                    <div className="mt-4 rounded-2xl p-3 bg-blue-500/10 border border-blue-500/20">
                    <div className="flex items-center gap-2 text-blue-600 dark:text-blue-300 font-medium text-sm">
                      <ShieldCheck className="w-4 h-4" />
                      Compliance Mode Enabled
                    </div>
                    <p className="text-xs mt-1 text-muted-foreground break-all">
                      Blockchain hash: {batchRecord.blockchain_hash}
                    </p>
                      <Button
                        variant="outline"
                        size="sm"
                        className="mt-3 rounded-xl"
                        onClick={async () => {
                          if (!batchRecord?.batch_id) return
                          try {
                            const m = await api.generateCpcbManifest({ batch_id: batchRecord.batch_id })
                            setManifestStatus(`Generated manifest: ${m.manifest_id}`)
                            window.open(api.getCpcbManifestDownloadUrl(m.pdf_file_name), '_blank')
                          } catch (e) {
                            setManifestStatus(e instanceof Error ? e.message : 'Failed to generate CPCB manifest')
                          }
                        }}
                      >
                        <FileUp className="w-4 h-4 mr-2" />
                        Export to CPCB
                      </Button>
                      {manifestStatus ? <p className="text-xs mt-2 text-muted-foreground">{manifestStatus}</p> : null}
                      {batchRecord?.cpcb_details && (
                          <div className="mt-3 rounded-2xl bg-background/60 p-3 border border-border">
                          <p className="text-xs font-medium">CPCB Form Summary</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Authorization: {batchRecord.cpcb_details.authorization_number} • Manifest: {batchRecord.cpcb_details.manifest_number}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Transporter: {batchRecord.cpcb_details.transporter_name} ({batchRecord.cpcb_details.transporter_vehicle_number})
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Destination: {batchRecord.cpcb_details.receiver_facility_name}
                          </p>
                        </div>
                      )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-3xl mt-6 frost-card">
            <CardHeader>
              <CardTitle>Nearby Buyers (Karnataka)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-4">
                {buyers.map((b) => (
                  <div key={b.id} className="rounded-3xl border border-border p-4 bg-card/80">
                    <p className="font-semibold">{b.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{b.material_accepted}</p>
                    <p className="text-sm mt-2">Price: ₹{b.price_per_ton}/ton</p>
                    <a href={`tel:${b.phone}`} className="inline-flex items-center text-sm text-primary mt-2">
                      <Phone className="w-4 h-4 mr-1" />
                      {b.phone}
                    </a>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl mt-6 frost-card">
            <CardHeader>
              <CardTitle>Next Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-border p-4">
                <div>
                  <p className="font-medium text-sm">Enable DPP</p>
                  <p className="text-xs text-muted-foreground">
                    Include digital product passport metadata for this batch.
                  </p>
                </div>
                <button
                  onClick={() => setEnableDpp((v) => !v)}
                  className={`relative h-7 w-12 rounded-full ${enableDpp ? 'bg-emerald-500' : 'bg-muted'}`}
                >
                  <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${enableDpp ? 'left-6' : 'left-1'}`} />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-border p-4">
                <div>
                  <p className="font-medium text-sm">List on Marketplace</p>
                  <p className="text-xs text-muted-foreground">
                    Create an OLX-style listing for common buyers.
                  </p>
                </div>
                <button
                  onClick={() => setEnableMarketplace((v) => !v)}
                  className={`relative h-7 w-12 rounded-full ${enableMarketplace ? 'bg-emerald-500' : 'bg-muted'}`}
                >
                  <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${enableMarketplace ? 'left-6' : 'left-1'}`} />
                </button>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  className="rounded-2xl"
                  onClick={() => {
                    if (!enableMarketplace) return
                    if (!batchRecord?.batch_id || !payload || !decision) return

                    const photo_url =
                      payload.photo_data_url ?? (payload.photo ? `data:image/jpeg;base64,${payload.photo}` : undefined)

                    const listingSeed = {
                      batchRecord,
                      payload,
                      decision,
                      dpp_enabled: enableDpp,
                      marketplace_enabled: enableMarketplace,
                      photo_url,
                      photo_name: payload.photo_name,
                    }
                    setSessionJsonSafely('marketplaceDraft', listingSeed)
                    window.location.href = '/marketplace/new'
                  }}
                  disabled={!enableMarketplace || !batchRecord?.batch_id}
                >
                  Prepare Marketplace Listing
                </Button>
                <Link href="/marketplace">
                  <Button className="rounded-2xl">
                    <Rocket className="w-4 h-4 mr-1" />
                    Open Marketplace
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/dashboard">
              <Button className="rounded-2xl">
                <Orbit className="w-4 h-4 mr-1" />
                Create Another Batch
              </Button>
            </Link>
            <Link href="/dashboard/seller">
              <Button variant="outline" className="rounded-2xl">Seller Dashboard</Button>
            </Link>
            <Link href="/compliance">
              <Button variant="outline" className="rounded-2xl">
                <FileBadge2 className="w-4 h-4 mr-1" />
                Compliance Center
              </Button>
            </Link>
          </div>
        </motion.div>
      </main>
    </div>
  )
}

