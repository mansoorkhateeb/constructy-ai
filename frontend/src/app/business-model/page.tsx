'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Briefcase,
  Building2,
  Coins,
  Recycle,
  Scale,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { revenueModel } from '@/lib/revenue'

const commissionRows = [
  { category: 'Concrete', percent: revenueModel.b2bCommissionByCategory.Concrete },
  { category: 'Metal', percent: revenueModel.b2bCommissionByCategory.Metal },
  { category: 'Bricks-Masonry', percent: revenueModel.b2bCommissionByCategory['Bricks-Masonry'] },
  { category: 'Wood', percent: revenueModel.b2bCommissionByCategory.Wood },
  { category: 'Mixed', percent: revenueModel.b2bCommissionByCategory.Mixed },
  { category: 'Other', percent: revenueModel.b2bCommissionByCategory.Other },
]

export default function BusinessModelPage() {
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
          <div className="mb-6">
            <Badge className="bg-primary/20 text-primary border-primary/30 mb-2">
              <Briefcase className="w-3 h-3 mr-1" />
              Business Model
            </Badge>
            <h1 className="text-3xl sm:text-4xl font-black font-heading">How RECLAIM-X Makes Money</h1>
            <p className="text-muted-foreground mt-2 max-w-3xl">
              Transparent, transaction-linked pricing designed to feel fair and predictable for every seller and buyer.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-4 mb-6">
            <Card className="rounded-3xl frost-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Coins className="w-5 h-5 text-primary" />
                  Convenience Fee (Per Batch)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  <strong>{revenueModel.convenienceFeePercent}%</strong> charged on every batch value.
                </p>
                <p>
                  Capped at <strong>₹{revenueModel.convenienceFeeCapInr.toLocaleString()}</strong> max per batch.
                </p>
                <p className="text-muted-foreground">
                  This ensures predictable fees and protects high-value transactions from excessive charges.
                </p>
              </CardContent>
            </Card>

            <Card className="rounded-3xl frost-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Scale className="w-5 h-5 text-primary" />
                  B2B Seller Commission
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p>
                  Minimum commission: <strong>{revenueModel.minimumB2bCommissionPercent}%</strong> on every marketplace B2B sale.
                </p>
                <p className="text-muted-foreground">
                  Final commission is material-category based to reflect handling complexity and market depth.
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="rounded-3xl frost-card mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Store className="w-5 h-5 text-primary" />
                Category-wise B2B Commission Table
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {commissionRows.map((row) => (
                  <div key={row.category} className="rounded-2xl border border-border p-4 bg-muted/40">
                    <p className="font-semibold">{row.category}</p>
                    <p className="text-xl font-bold mt-1">{row.percent}%</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <Card className="rounded-3xl frost-card">
              <CardContent className="p-5">
                <p className="flex items-center gap-2 font-semibold"><Building2 className="w-4 h-4 text-primary" /> Value to Sellers</p>
                <p className="text-sm text-muted-foreground mt-2">Faster sale cycles, cleaner buyer matching, and transparent fee visibility before publish.</p>
              </CardContent>
            </Card>
            <Card className="rounded-3xl frost-card">
              <CardContent className="p-5">
                <p className="flex items-center gap-2 font-semibold"><Users className="w-4 h-4 text-primary" /> Value to Buyers</p>
                <p className="text-sm text-muted-foreground mt-2">Better material traceability, quality signals, and direct B2B inquiry pipeline.</p>
              </CardContent>
            </Card>
            <Card className="rounded-3xl frost-card">
              <CardContent className="p-5">
                <p className="flex items-center gap-2 font-semibold"><TrendingUp className="w-4 h-4 text-primary" /> Platform Growth</p>
                <p className="text-sm text-muted-foreground mt-2">Revenue scales with transaction volume and category mix, aligning platform incentives with market activity.</p>
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard/new-batch">
              <Button className="rounded-2xl">Start New Batch</Button>
            </Link>
            <Link href="/marketplace/new">
              <Button variant="outline" className="rounded-2xl">Create Marketplace Listing</Button>
            </Link>
          </div>
        </motion.div>
      </main>
    </div>
  )
}
