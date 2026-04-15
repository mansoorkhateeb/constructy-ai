'use client'

import Link from 'next/link'
import { Recycle, ArrowRight, Leaf, TrendingUp, CheckCircle2, MapPin, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

const features = [
  {
    icon: CheckCircle2,
    title: 'Smart Waste Classification',
    description: 'AI-powered decisions on reuse, recycling, or disposal with transparent reasoning.',
  },
  {
    icon: TrendingUp,
    title: 'B2B Marketplace',
    description: 'List, discover, and transact construction waste at scale with real pricing.',
  },
  {
    icon: Leaf,
    title: 'Digital Product Passports',
    description: 'Optional blockchain tracking for full supply chain traceability.',
  },
]

const stats = [
  { value: '100+', label: 'Waste Types' },
  { value: '₹2.5M', label: 'Active Listings' },
  { value: '500+', label: 'Sellers' },
]

const sampleListings = [
  { type: 'Steel Scrap', quantity: '50 tons', price: '₹3,50,000', location: 'Mumbai' },
  { type: 'Concrete Debris', quantity: '120 tons', price: '₹4,80,000', location: 'Bangalore' },
  { type: 'Wood Waste', quantity: '35 tons', price: '₹1,75,000', location: 'Delhi' },
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <header className="sticky top-0 z-50 glass border-b border-border/40">
        <div className="max-w-7xl mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg">
            <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-5 h-5 text-white" />
            </div>
            Technotsav
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            <Link href="/marketplace" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Marketplace</Link>
            <Link href="/dashboard/seller" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Sell</Link>
            <Link href="/dashboard/buyer" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Buy</Link>
            <Link href="/business-model" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Business Model</Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/dashboard">
              <Button size="sm">Launch App</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="px-4 sm:px-6 lg:px-8 py-24 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-[1.2fr_0.8fr] gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6">
              <Leaf className="w-4 h-4" />
              Circular Economy Platform
            </div>
            <h1 className="text-5xl sm:text-6xl font-bold leading-tight mb-6">
              Turn Construction Waste Into<br />
              <span className="text-primary">Profitable Assets</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mb-8 leading-relaxed">
              Real-time marketplace for construction waste and demolition debris. Connect buyers and sellers, classify materials with AI, and track everything with optional digital product passports.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              <Link href="/dashboard/new-batch">
                <Button size="lg" className="gap-2">
                  Create Waste Batch
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/marketplace">
                <Button size="lg" variant="outline">
                  Browse Marketplace
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4">
              {stats.map((stat) => (
                <div key={stat.label}>
                  <p className="text-2xl font-bold text-primary">{stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Live Listings Preview */}
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground font-medium px-1">SAMPLE LISTINGS</p>
            {sampleListings.map((listing, i) => (
              <Card key={i} className="interactive-tilt cursor-pointer hover:border-primary/40">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold">{listing.type}</p>
                      <p className="text-sm text-muted-foreground">{listing.quantity}</p>
                    </div>
                    <p className="font-bold text-primary">{listing.price}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="w-3 h-3" />
                    {listing.location}
                  </div>
                </CardContent>
              </Card>
            ))}
            <Button variant="outline" className="w-full" asChild>
              <Link href="/marketplace">View All Listings →</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-muted/20 px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Why Choose Technotsav?</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Built for real waste management businesses. Practical, transparent, and focused on actual operations.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, i) => {
              const Icon = feature.icon
              return (
                <Card key={i}>
                  <CardContent className="p-8">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <Icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="font-semibold mb-2">{feature.title}</h3>
                    <p className="text-sm text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 sm:px-6 lg:px-8 py-20">
        <div className="max-w-4xl mx-auto">
          <Card className="gradient-primary/10 border-primary/20">
            <CardContent className="p-12">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-8">
                <div>
                  <h3 className="text-2xl font-bold mb-2">Ready to list or find waste materials?</h3>
                  <p className="text-muted-foreground">Join hundreds of buyers and sellers on the platform.</p>
                </div>
                <Link href="/dashboard">
                  <Button size="lg" className="whitespace-nowrap">
                    Get Started
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <Recycle className="w-4 h-4" />
            Technotsav - Circular Economy Platform
          </div>
          <div className="flex items-center gap-6">
            <Link href="/business-model" className="hover:text-foreground transition-colors">Business Model</Link>
            <Link href="/dashboard" className="hover:text-foreground transition-colors">Dashboard</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
