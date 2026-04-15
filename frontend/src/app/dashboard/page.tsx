'use client'

// Updated for final realistic MVP - Caveat fixes applied
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Recycle, ShoppingBag, Store, UserRound, ArrowRight, Sparkles, Zap, Scale } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { Badge } from '@/components/ui/badge'

export default function DashboardHomePage() {
  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-6xl mx-auto h-16 px-4 flex items-center justify-between">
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
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-2 mb-2">
            <Badge className="bg-primary/20 text-primary border-primary/30">
              <Sparkles className="w-3 h-3 mr-1" />
              Mission Control
            </Badge>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black">Dashboard</h1>
          <p className="text-muted-foreground mt-1 mb-6 max-w-2xl">
            Choose your workflow: create batches, sell waste, or buy listed material.
          </p>

          <div className="grid md:grid-cols-2 gap-4">
            <Card className="rounded-3xl frost-card interactive-tilt">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Recycle className="w-5 h-5 text-primary" />
                  New Batch Flow
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  30-second flow to capture waste batch, get decision, and generate QR payload.
                </p>
                <Link href="/dashboard/new-batch">
                  <Button className="rounded-2xl">
                    Start New Batch
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="rounded-3xl frost-card interactive-tilt">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-primary" />
                  Marketplace
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Browse all active listings in OLX mode.
                </p>
                <Link href="/marketplace">
                  <Button variant="outline" className="rounded-2xl">
                    Open Marketplace
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="rounded-3xl frost-card interactive-tilt">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Store className="w-5 h-5 text-primary" />
                  Seller Dashboard
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Manage your listings and mark batches as sold.
                </p>
                <Link href="/dashboard/seller">
                  <Button variant="outline" className="rounded-2xl">Go to Seller View</Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="rounded-3xl frost-card interactive-tilt">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserRound className="w-5 h-5 text-primary" />
                  Buyer Dashboard
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Discover available batches and contact sellers quickly.
                </p>
                <Link href="/dashboard/buyer">
                  <Button variant="outline" className="rounded-2xl">Go to Buyer View</Button>
                </Link>
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-3xl frost-card mt-5">
            <CardContent className="p-5 flex items-center gap-3 text-sm text-muted-foreground">
              <Zap className="w-4 h-4 text-primary" />
              Pro tip: run the batch flow, then list directly to marketplace with DPP toggle ON for a killer demo.
            </CardContent>
          </Card>

          <Card className="rounded-3xl frost-card mt-5 border-emerald-500/30">
            <CardContent className="p-5 text-sm text-muted-foreground">
              <p className="font-semibold text-foreground flex items-center gap-2">
                <Scale className="w-4 h-4 text-emerald-500" />
                Revenue Model: Fee-Based
              </p>
              <p className="mt-1">
                Every batch has a 10% convenience fee (max ₹2,000) and B2B marketplace sales include seller commission (minimum 5%, category-based).
              </p>
              <Link href="/routes">
                <Button variant="outline" className="rounded-2xl mt-3">View Business Model</Button>
              </Link>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  )
}

