'use client'

// Updated for final realistic MVP - Caveat fixes applied
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Recycle, Sparkles, Compass, Megaphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { api, MarketplaceListing } from '@/lib/api'

export default function MarketplacePage() {
  const [rows, setRows] = useState<MarketplaceListing[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.getMarketplaceListings()
        setRows(res.listings)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            RECLAIM-X Marketplace
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-6xl mx-auto pt-24 pb-12 px-4">
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-primary/20 text-primary border-primary/30">
                <Sparkles className="w-3 h-3 mr-1" />
                OLX Mode
              </Badge>
            </div>
            <h1 className="text-3xl font-black">Marketplace</h1>
            <p className="text-muted-foreground">Browse construction waste batches listed for sale.</p>
          </div>

          {loading ? (
            <p className="text-muted-foreground">Loading listings...</p>
          ) : rows.length === 0 ? (
            <Card className="rounded-3xl frost-card">
              <CardContent className="p-6">
                No listings yet.
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rows.map((r) => (
                <Card key={r.listing_id} className="rounded-3xl frost-card interactive-tilt">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      {r.title}
                      {r.is_boosted && (
                        <Badge className="bg-amber-500/20 text-amber-600 border-amber-500/30">
                          <Megaphone className="w-3 h-3 mr-1" />
                          Sponsored
                        </Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground line-clamp-2">{r.description}</p>
                    <div className="flex items-center justify-between text-sm">
                      <span>{r.quantity_tons} tons</span>
                      <Badge>{r.primary_category}</Badge>
                    </div>
                    <div className="text-sm">Location: {r.location}</div>
                    <div className="text-lg font-bold">₹{r.asking_price_inr.toLocaleString()}</div>
                    <Link href={`/marketplace/${r.listing_id}`}>
                      <Button className="w-full rounded-2xl">
                        <Compass className="w-4 h-4 mr-1" />
                        View Listing
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </motion.div>
      </main>
    </div>
  )
}

