'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { Recycle, Route, ArrowRight, Store, UserRound, Factory, Compass, Scale } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ui/theme-toggle'

const destinations = [
  {
    title: 'New Batch',
    description: 'Capture a batch, run decision engine, and generate QR payload.',
    href: '/dashboard/new-batch',
    icon: Factory,
  },
  {
    title: 'Marketplace',
    description: 'Browse OLX-style listings and inspect active offers.',
    href: '/marketplace',
    icon: Store,
  },
  {
    title: 'Seller Dashboard',
    description: 'Manage your listings and mark completed sales.',
    href: '/dashboard/seller',
    icon: Route,
  },
  {
    title: 'Buyer Dashboard',
    description: 'Filter listings and send direct inquiry to sellers.',
    href: '/dashboard/buyer',
    icon: UserRound,
  },
  {
    title: 'Revenue Model',
    description: 'See the complete fee structure and business model.',
    href: '/business-model',
    icon: Scale,
  },
]

export default function RoutesPage() {
  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            RECLAIM-X Routes
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-6xl mx-auto pt-24 pb-12 px-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-6">
            <Badge className="bg-primary/20 text-primary border-primary/30 mb-2">
              <Compass className="w-3 h-3 mr-1" />
              Smart Navigation
            </Badge>
            <h1 className="text-3xl font-black font-heading">Where do you want to go?</h1>
            <p className="text-muted-foreground mt-1">
              Your personal launchpad for every workflow without menu friction.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {destinations.map((d) => (
              <Card key={d.href} className="rounded-3xl frost-card interactive-tilt">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <d.icon className="w-5 h-5 text-primary" />
                    {d.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">{d.description}</p>
                  <Link href={d.href}>
                    <Button className="rounded-2xl">
                      Open
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>
      </main>
    </div>
  )
}

