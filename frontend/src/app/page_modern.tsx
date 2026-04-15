'use client'

import Link from 'next/link'
import { Recycle, ArrowRight, Zap, TrendingUp, Shield, MapPin, ChevronRight, Smartphone } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { Card, CardContent } from '@/components/ui/card'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Mobile-First Header */}
      <header className="sticky top-0 z-50 glass border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-5 h-5 text-white" />
            </div>
            <span className="text-lg">Technotsav</span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            <Link href="/marketplace" className="text-sm text-muted-foreground hover:text-foreground transition-smooth">Marketplace</Link>
            <Link href="/dashboard" className="text-sm text-muted-foreground hover:text-foreground transition-smooth">Dashboard</Link>
            <Link href="/business-model" className="text-sm text-muted-foreground hover:text-foreground transition-smooth">Business</Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <Link href="/dashboard" className="hidden sm:block">
              <Button size="sm">Launch App</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section - Mobile First */}
      <section className="px-4 sm:px-6 py-12 sm:py-20">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            {/* Text Content */}
            <div className="space-y-6 order-2 md:order-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 w-fit">
                <Zap className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">Your Waste Marketplace</span>
              </div>

              <div className="space-y-2">
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight">
                  Sell Waste,<br />Make Money
                </h1>
                <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
                  Connect with buyers instantly. Fair prices. Real transactions. Zero hassle.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <Link href="/dashboard/new-batch" className="flex-1 sm:flex-none">
                  <Button size="lg" className="w-full sm:w-auto">
                    Start Selling
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
                <Link href="/marketplace" className="flex-1 sm:flex-none">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto">
                    Browse Materials
                  </Button>
                </Link>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-border">
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-primary">₹2.5M</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">Active Listings</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-primary">500+</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">Sellers</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-bold text-primary">100+</p>
                  <p className="text-xs sm:text-sm text-muted-foreground">Materials</p>
                </div>
              </div>
            </div>

            {/* Visual - Mobile Friendly */}
            <div className="order-1 md:order-2">
              <div className="relative">
                {/* Floating Card 1 */}
                <Card className="p-4 sm:p-6 mb-4 shadow-lg hover:shadow-lg transition-smooth">
                  <CardContent className="p-0 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-sm sm:text-base">Steel Scrap</p>
                        <p className="text-xs sm:text-sm text-muted-foreground">50 tons</p>
                      </div>
                      <p className="font-bold text-primary text-sm sm:text-base">₹3.5L</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="w-3 h-3" />
                      Mumbai
                    </div>
                  </CardContent>
                </Card>

                {/* Floating Card 2 */}
                <Card className="p-4 sm:p-6 shadow-lg hover:shadow-lg transition-smooth">
                  <CardContent className="p-0 space-y-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-sm sm:text-base">Concrete</p>
                        <p className="text-xs sm:text-sm text-muted-foreground">120 tons</p>
                      </div>
                      <p className="font-bold text-primary text-sm sm:text-base">₹4.8L</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="w-3 h-3" />
                      Bangalore
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="px-4 sm:px-6 py-12 sm:py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-10 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-3">Why Sellers Love Us</h2>
            <p className="text-muted-foreground text-sm sm:text-base">Simple, fast, and fair pricing</p>
          </div>

          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
            {[
              { icon: Zap, title: 'List in 30 Seconds', desc: 'Upload photo, set price, done' },
              { icon: TrendingUp, title: 'Get Real Offers', desc: 'Buyers compete for your waste' },
              { icon: Shield, title: 'Secure Transactions', desc: 'Payment protection guaranteed' },
              { icon: MapPin, title: 'Local Buyers', desc: 'Find customers in your area' },
              { icon: Smartphone, title: 'Mobile First', desc: 'Works perfectly on any device' },
              { icon: Recycle, title: 'Eco Impact', desc: 'Track your waste diverted' },
            ].map((feature, i) => {
              const Icon = feature.icon
              return (
                <Card key={i} className="p-5 sm:p-6 hover:border-primary/50 transition-smooth">
                  <CardContent className="p-0 space-y-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm sm:text-base">{feature.title}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground mt-1">{feature.desc}</p>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="px-4 sm:px-6 py-12 sm:py-20">
        <div className="max-w-4xl mx-auto">
          <Card className="gradient-primary/5 border-primary/10 p-6 sm:p-10 text-center">
            <CardContent className="p-0 space-y-4">
              <h3 className="text-2xl sm:text-3xl font-bold">Ready to turn waste into profit?</h3>
              <p className="text-muted-foreground text-sm sm:text-base">Join hundreds of sellers making ₹50K+ monthly</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
                <Link href="/dashboard/new-batch" className="flex-1 sm:flex-none">
                  <Button size="lg" className="w-full">Get Started Free</Button>
                </Link>
                <Link href="/marketplace" className="flex-1 sm:flex-none">
                  <Button size="lg" variant="outline" className="w-full">Browse Listings</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-4 sm:px-6 py-8 border-t border-border">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 mb-8">
            <div>
              <h4 className="font-semibold text-sm mb-3">Product</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><Link href="/marketplace" className="hover:text-foreground transition-smooth">Marketplace</Link></li>
                <li><Link href="/dashboard" className="hover:text-foreground transition-smooth">Dashboard</Link></li>
                <li><Link href="/business-model" className="hover:text-foreground transition-smooth">Pricing</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-3">Company</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-smooth">About</a></li>
                <li><a href="#" className="hover:text-foreground transition-smooth">Blog</a></li>
                <li><a href="#" className="hover:text-foreground transition-smooth">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-3">Legal</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-smooth">Privacy</a></li>
                <li><a href="#" className="hover:text-foreground transition-smooth">Terms</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-sm mb-3">Social</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><a href="#" className="hover:text-foreground transition-smooth">Twitter</a></li>
                <li><a href="#" className="hover:text-foreground transition-smooth">LinkedIn</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-border pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Recycle className="w-4 h-4" />
              © 2026 Technotsav. All rights reserved.
            </div>
            <div className="text-center sm:text-right">Made for the circular economy</div>
          </div>
        </div>
      </footer>
    </div>
  )
}
