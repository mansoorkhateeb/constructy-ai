'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Recycle, Search, Filter, Plus, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { api, MarketplaceListing } from '@/lib/api'

const CATEGORIES = ['All', 'Concrete', 'Metal', 'Bricks-Masonry', 'Wood', 'Mixed', 'Other']

function verificationBadge(status: MarketplaceListing['verification_status']) {
  if (status === 'verified') {
    return <span className="inline-flex items-center px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">Verified</span>
  }
  if (status === 'rejected') {
    return <span className="inline-flex items-center px-2 py-1 rounded-full bg-red-500/15 text-red-700 dark:text-red-300 text-[11px] font-semibold">Rejected</span>
  }
  return <span className="inline-flex items-center px-2 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">Pending</span>
}

export default function MarketplacePage() {
  const [rows, setRows] = useState<MarketplaceListing[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')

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

  const filtered = rows.filter(r => {
    const matchCategory = selectedCategory === 'All' || r.primary_category === selectedCategory
    const matchSearch = r.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                       r.description.toLowerCase().includes(searchQuery.toLowerCase())
    return matchCategory && matchSearch
  })

  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      {/* Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="app-container h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg hidden sm:inline">Technotsav</span>
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link href="/dashboard/new-batch">
              <Button size="sm" className="hidden sm:flex">
                <Plus className="w-4 h-4 mr-1" />
                List Material
              </Button>
            </Link>
            <Link href="/dashboard/new-batch" className="sm:hidden">
              <Button size="sm" className="px-2">
                <Plus className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="app-container py-7 sm:py-9">
        {/* Title Section */}
        <div className="mb-7">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2 title-section">Marketplace</h1>
          <p className="text-sm body-soft">Browse {filtered.length} live listings with richer context and cleaner decisions.</p>
        </div>

        {/* Search Bar */}
        <div className="mb-7">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search materials..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 sm:py-3 input-soft text-foreground placeholder:text-muted-foreground"
              />
            </div>
          </div>

        {/* Category Filters - Mobile Scrollable */}
        <div className="mb-7 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="flex gap-2 min-w-min sm:flex-wrap">
            {CATEGORIES.map(cat => (
              <Button
                key={cat}
                variant={selectedCategory === cat ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(cat)}
                className="whitespace-nowrap"
              >
                {cat}
              </Button>
            ))}
          </div>
        </div>

        {/* Listings Grid - Mobile First */}
        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="h-40 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-muted-foreground mb-4">No listings found</p>
            <Link href="/dashboard/new-batch">
              <Button>Create First Listing</Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {filtered.map((listing) => (
              <Link key={listing.listing_id} href={`/marketplace/${listing.listing_id}`}>
                <Card className="h-full frost-card interactive-tilt cursor-pointer">
                  <CardContent className="p-4 sm:p-5 h-full flex flex-col justify-between">
                    {/* Header */}
                    <div className="mb-3">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h3 className="font-bold text-sm sm:text-base line-clamp-2">{listing.title}</h3>
                        <div className="flex flex-col items-end gap-1">
                          {listing.is_boosted && (
                            <span className="flex-shrink-0 inline-flex items-center px-2 py-1 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-400 text-xs font-semibold">
                              Featured
                            </span>
                          )}
                          {verificationBadge(listing.verification_status)}
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2">{listing.description}</p>
                    </div>

                    {/* Details */}
                    <div className="space-y-2 mb-4 pb-4 border-t border-border">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="text-muted-foreground">Quantity:</span>
                        <span className="font-semibold">{listing.quantity_tons} tons</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs sm:text-sm">
                        <MapPin className="w-3 h-3 flex-shrink-0 text-muted-foreground" />
                        <span className="truncate text-muted-foreground">{listing.location}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Category:</span>
                        <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-medium">
                          {listing.primary_category}
                        </span>
                      </div>
                    </div>

                    {/* Pricing & CTA */}
                    <div>
                      <div className="mb-3">
                        <p className="text-xl sm:text-2xl font-bold text-primary">₹{(listing.asking_price_inr / 100000).toFixed(1)}L</p>
                        <p className="text-xs text-muted-foreground">₹{(listing.asking_price_inr / listing.quantity_tons).toFixed(0)}/ton</p>
                      </div>
                      <Button size="sm" className="w-full">View Details</Button>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

