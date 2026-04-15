'use client'

// Updated for final realistic MVP - Caveat fixes applied
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import {
  ChevronRight,
  MapPin,
  Loader2,
  Check,
  AlertCircle,
  Recycle,
  Home,
  Wand2,
  ShieldCheck,
  Store,
  ShoppingBag,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import {
  api,
  PrimaryCategory,
  TagLevel,
  AISuggestion,
} from '@/lib/api'

const CATEGORIES: { value: PrimaryCategory; label: string; emoji: string }[] = [
  { value: 'Concrete', label: 'Concrete', emoji: '🧱' },
  { value: 'Bricks-Masonry', label: 'Bricks & Masonry', emoji: '🏗️' },
  { value: 'Wood', label: 'Wood', emoji: '🪵' },
  { value: 'Mixed', label: 'Mixed', emoji: '🔀' },
  { value: 'Other', label: 'Other', emoji: '❓' },
]

type Screen = 'start' | 'category' | 'details' | 'review' | 'results'

interface BatchState {
  category: PrimaryCategory | null
  subcategory: string | null
  metal_presence: TagLevel | null
  contamination: TagLevel | null
  quantity_tons: number | null
  location: string
  compliance_mode: boolean
  suggestion?: AISuggestion
  available_subcategories?: string[]
}

export default function BatchPage() {
  const [screen, setScreen] = useState<Screen>('start')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [batch, setBatch] = useState<BatchState>({
    category: null,
    subcategory: null,
    metal_presence: null,
    contamination: null,
    quantity_tons: null,
    location: 'Mysuru',
    compliance_mode: false,
  })
  const [results, setResults] = useState<any>(null)
  const [enableDpp, setEnableDpp] = useState(false)

  const qrImageUrl =
    results?.batchRecord?.qr_data
      ? `https://quickchart.io/qr?size=280&text=${encodeURIComponent(results.batchRecord.qr_data)}`
      : ''

  useEffect(() => {
    setBatch((prev) => ({ ...prev, location: 'Mysuru' }))
  }, [])

  const handleNewBatch = () => {
    setScreen('category')
    setError(null)
  }

  const handleCategorySelect = async (category: PrimaryCategory) => {
    setBatch((prev) => ({ ...prev, category }))
    setLoading(true)
    try {
      const response = await api.classify({ primary_category: category })
      setBatch((prev) => ({
        ...prev,
        suggestion: response.suggestion,
        available_subcategories: response.available_subcategories,
      }))
      setScreen('details')
    } catch {
      setError('Failed to fetch AI suggestion. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleDetailsConfirm = () => {
    if (!batch.subcategory || !batch.metal_presence || !batch.contamination || !batch.quantity_tons) {
      setError('Please complete all fields.')
      return
    }
    setError(null)
    setScreen('review')
  }

  const handleReview = async () => {
    if (!batch.category) return
    setLoading(true)
    setError(null)
    try {
      const response = await api.decide({
        primary_category: batch.category,
        subcategory: batch.subcategory || '',
        metal_presence: batch.metal_presence || 'Low',
        contamination: batch.contamination || 'Low',
        quantity_tons: batch.quantity_tons || 1,
      })

      const batchRecord = await api.createBatch({
        primary_category: batch.category,
        subcategory: batch.subcategory || '',
        metal_presence: batch.metal_presence || 'Low',
        contamination: batch.contamination || 'Low',
        quantity_tons: batch.quantity_tons || 1,
        location: batch.location,
        compliance_mode: batch.compliance_mode,
      })

      setResults({ ...response, batchRecord })
      setScreen('results')
    } catch {
      setError('Failed to create batch. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <nav className="fixed top-0 left-0 right-0 z-40 glass border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                <Recycle className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-sm">RECLAIM-X</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </nav>

      <main className="pt-24 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <AnimatePresence mode="wait">
            {screen === 'start' && (
              <motion.div key="start" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <div className="text-center mb-8">
                  <Badge className="mb-3 bg-primary/20 text-primary border-primary/30">
                    <Wand2 className="w-3 h-3 mr-1" />
                    30-Second Flow
                  </Badge>
                  <h1 className="text-3xl sm:text-4xl font-black mb-2">Create New Batch</h1>
                  <p className="text-muted-foreground">
                    Practical flow with real-world decisions and marketplace-ready output.
                  </p>
                </div>

                <Card className="rounded-3xl overflow-hidden frost-card interactive-tilt">
                  <CardContent className="p-8 text-center">
                    <div className="mb-6">
                      <div className="w-20 h-20 rounded-full gradient-primary flex items-center justify-center mx-auto mb-4 shadow-xl shadow-primary/30">
                        <Recycle className="w-10 h-10 text-white" />
                      </div>
                      <h2 className="text-xl font-bold mb-2">Ready to kick off?</h2>
                      <p className="text-sm text-muted-foreground mb-4">
                        <span className="flex items-center justify-center gap-1">
                          <MapPin className="w-4 h-4" />
                          {batch.location}
                        </span>
                      </p>
                    </div>

                    <Button onClick={handleNewBatch} className="w-full py-6 text-lg rounded-2xl">
                      New Batch
                      <ChevronRight className="w-5 h-5 ml-2" />
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {screen === 'category' && !loading && (
              <motion.div key="category" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <div className="text-center mb-8">
                  <h1 className="text-2xl font-black mb-2">Primary Category</h1>
                  <p className="text-sm text-muted-foreground">Select the main material type</p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 mb-6">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      onClick={() => handleCategorySelect(cat.value)}
                      className="p-4 rounded-2xl border-2 border-border/70 bg-card/70 hover:border-primary/50 hover:bg-muted transition-all interactive-tilt"
                    >
                      <div className="text-3xl mb-2">{cat.emoji}</div>
                      <div className="text-sm font-medium">{cat.label}</div>
                    </button>
                  ))}
                </div>

                <Button variant="outline" onClick={() => setScreen('start')} className="w-full rounded-xl">
                  Back
                </Button>
              </motion.div>
            )}

            {screen === 'details' && batch.category && !loading && (
              <motion.div key="details" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <div className="text-center mb-8">
                  <h1 className="text-2xl font-black mb-2">Material Details</h1>
                  <p className="text-sm text-muted-foreground">{batch.category} → Subcategory & Tags</p>
                </div>

                <Card className="rounded-3xl overflow-hidden mb-6 frost-card">
                  <CardContent className="p-6 space-y-6">
                    {batch.suggestion && (
                      <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                        <div className="flex gap-2 items-start">
                          <AlertCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                          <div className="text-sm">
                            <div className="font-semibold text-blue-600 dark:text-blue-400">AI Suggestion</div>
                            <div className="text-xs text-muted-foreground mt-1">{batch.suggestion.reasoning}</div>
                            <div className="text-xs mt-2">Confidence: {(batch.suggestion.confidence * 100).toFixed(0)}%</div>
                            <div className="text-xs mt-1 text-blue-600 dark:text-blue-400">User confirmation required</div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium mb-3">Subcategory</label>
                      <div className="flex flex-wrap gap-2">
                        {batch.available_subcategories?.map((sub) => (
                          <button
                            key={sub}
                            onClick={() => setBatch((prev) => ({ ...prev, subcategory: batch.subcategory === sub ? null : sub }))}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                              batch.subcategory === sub ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
                            }`}
                          >
                            {sub}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-3">Metal Presence</label>
                      <div className="flex gap-2">
                        {(['Low', 'Medium', 'High'] as TagLevel[]).map((level) => (
                          <button
                            key={level}
                            onClick={() => setBatch((prev) => ({ ...prev, metal_presence: level }))}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                              batch.metal_presence === level ? 'bg-amber-500/20 border border-amber-500' : 'bg-muted hover:bg-muted/80'
                            }`}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-3">Contamination</label>
                      <div className="flex gap-2">
                        {(['Low', 'Medium', 'High'] as TagLevel[]).map((level) => (
                          <button
                            key={level}
                            onClick={() => setBatch((prev) => ({ ...prev, contamination: level }))}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                              batch.contamination === level ? 'bg-red-500/20 border border-red-500' : 'bg-muted hover:bg-muted/80'
                            }`}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-3">Quantity: {batch.quantity_tons || '0'} tons</label>
                      <input
                        type="range"
                        min="0.1"
                        max="100"
                        step="0.5"
                        value={batch.quantity_tons || 0}
                        onChange={(e) => setBatch((prev) => ({ ...prev, quantity_tons: parseFloat(e.target.value) || 0 }))}
                        className="w-full accent-primary"
                      />
                    </div>
                  </CardContent>
                </Card>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setScreen('category')} className="flex-1 rounded-xl">Back</Button>
                  <Button
                    onClick={handleDetailsConfirm}
                    className="flex-1 rounded-xl"
                    disabled={!batch.subcategory || !batch.metal_presence || !batch.contamination || !batch.quantity_tons}
                  >
                    Review
                  </Button>
                </div>
              </motion.div>
            )}

            {screen === 'review' && batch.category && !loading && (
              <motion.div key="review" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <div className="text-center mb-8">
                  <h1 className="text-2xl font-black mb-2">Confirm Batch</h1>
                </div>

                <Card className="rounded-3xl overflow-hidden mb-6 frost-card">
                  <CardContent className="p-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div><div className="text-xs text-muted-foreground">Category</div><div className="font-bold">{batch.category}</div></div>
                      <div><div className="text-xs text-muted-foreground">Subcategory</div><div className="font-bold">{batch.subcategory}</div></div>
                      <div><div className="text-xs text-muted-foreground">Metal</div><div className="font-bold">{batch.metal_presence}</div></div>
                      <div><div className="text-xs text-muted-foreground">Contamination</div><div className="font-bold">{batch.contamination}</div></div>
                      <div className="col-span-2"><div className="text-xs text-muted-foreground">Quantity</div><div className="font-bold">{batch.quantity_tons} tons</div></div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-2xl overflow-hidden mb-6 frost-card">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-sm flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" />Compliance Mode</div>
                        <div className="text-xs text-muted-foreground">For EPR projects (optional)</div>
                      </div>
                      <button
                        onClick={() => setBatch((prev) => ({ ...prev, compliance_mode: !prev.compliance_mode }))}
                        className={`relative w-12 h-7 rounded-full transition-colors ${batch.compliance_mode ? 'bg-green-500' : 'bg-muted'}`}
                      >
                        <div className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${batch.compliance_mode ? 'translate-x-5' : ''}`} />
                      </button>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => setScreen('details')} className="flex-1 rounded-xl">Back</Button>
                  <Button onClick={handleReview} className="flex-1 rounded-xl">
                    <Check className="w-4 h-4 mr-2" />
                    Create Batch
                  </Button>
                </div>
              </motion.div>
            )}

            {screen === 'results' && results && !loading && (
              <motion.div key="results" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                    <Check className="w-8 h-8 text-green-600" />
                  </div>
                  <h1 className="text-2xl font-black mb-2">Batch Created</h1>
                  <p className="text-sm text-muted-foreground font-mono">{results.batchRecord.batch_id}</p>
                </div>

                <Card className="rounded-3xl overflow-hidden mb-6 frost-card">
                  <CardHeader className="bg-gradient-to-r from-primary/10 to-emerald-500/10">
                    <div className="flex items-center gap-3">
                      <Badge className="bg-emerald-500">{results.decision.action}</Badge>
                      <CardTitle>{results.decision.action}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 space-y-4">
                    {qrImageUrl ? (
                      <div className="flex justify-center">
                        <img src={qrImageUrl} alt="Batch QR code" className="w-52 h-52 rounded-xl border border-border bg-white p-2" />
                      </div>
                    ) : null}
                    <p className="text-sm">{results.decision.reasoning}</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 bg-emerald-500/10 rounded-lg">
                        <div className="text-xs text-muted-foreground">Value</div>
                        <div className="text-lg font-bold text-emerald-600">₹{results.decision.economic_value_inr.toLocaleString()}</div>
                      </div>
                      <div className="p-3 bg-blue-500/10 rounded-lg">
                        <div className="text-xs text-muted-foreground">CO₂ Saved</div>
                        <div className="text-lg font-bold text-blue-600">{results.decision.co2_savings_kg.toFixed(0)} kg</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {results.nearby_buyers?.length > 0 && (
                  <Card className="rounded-3xl overflow-hidden mb-6 frost-card">
                    <CardHeader><CardTitle>Nearby Buyers</CardTitle></CardHeader>
                    <CardContent className="space-y-3">
                      {results.nearby_buyers.map((b: any) => (
                        <div key={b.id} className="p-4 bg-muted/60 rounded-lg">
                          <div className="flex justify-between mb-2">
                            <div className="font-medium text-sm">{b.name}</div>
                            <Badge variant="secondary">{b.distance_km}km</Badge>
                          </div>
                          <a href={`tel:${b.phone}`} className="text-sm text-primary hover:underline">{b.phone}</a>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                <Card className="rounded-2xl overflow-hidden mb-6 frost-card">
                  <CardHeader>
                    <CardTitle className="text-base">Next Step: Marketplace Listing</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between rounded-2xl border border-border p-4">
                      <div>
                        <div className="font-medium text-sm flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-primary" />
                          Enable DPP for this listing
                        </div>
                        <div className="text-xs text-muted-foreground">Optional compliance metadata on listing publish</div>
                      </div>
                      <button
                        onClick={() => setEnableDpp((v) => !v)}
                        className={`relative w-12 h-7 rounded-full transition-colors ${enableDpp ? 'bg-green-500' : 'bg-muted'}`}
                      >
                        <div className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full transition-transform ${enableDpp ? 'translate-x-5' : ''}`} />
                      </button>
                    </div>

                    <Button
                      className="w-full rounded-xl"
                      onClick={() => {
                        const listingSeed = {
                          batchRecord: results.batchRecord,
                          payload: {
                            primary_category: batch.category,
                            subcategory: batch.subcategory,
                            quantity_tons: batch.quantity_tons,
                            location: batch.location,
                          },
                          decision: results.decision,
                          dpp_enabled: enableDpp,
                          marketplace_enabled: true,
                        }
                        sessionStorage.setItem('marketplaceDraft', JSON.stringify(listingSeed))
                        window.location.href = '/marketplace/new'
                      }}
                    >
                      <ShoppingBag className="w-4 h-4 mr-2" />
                      List This Batch on Marketplace
                    </Button>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Link href="/marketplace" className="w-full">
                    <Button variant="outline" className="w-full rounded-xl">
                      <Store className="w-4 h-4 mr-2" />
                      Open Marketplace
                    </Button>
                  </Link>
                  <Link href="/" className="w-full">
                    <Button className="w-full rounded-xl py-6">
                      <Home className="w-4 h-4 mr-2" />
                      Back Home
                    </Button>
                  </Link>
                </div>
              </motion.div>
            )}

            {loading && (
              <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center py-20">
                <Loader2 className="w-12 h-12 text-primary animate-spin mb-4" />
                <p>Processing...</p>
              </motion.div>
            )}
          </AnimatePresence>

          {error && <p className="mt-5 text-sm text-red-500 text-center">{error}</p>}
        </div>
      </main>
    </div>
  )
}

