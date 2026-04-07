'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  Recycle, 
  BarChart3, 
  MapPin, 
  Upload,
  Leaf,
  AlertTriangle,
  TrendingUp,
  Zap,
  ArrowRight,
  ChevronRight,
  CheckCircle2,
  Building2,
  Scale,
  Sparkles,
  Loader2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ThemeToggle } from '@/components/ui/theme-toggle'

const navItems = [
  { icon: Upload, label: 'Dashboard', href: '/dashboard' },
  { icon: BarChart3, label: 'Analysis', href: '/analysis', active: true },
  { icon: MapPin, label: 'Routes', href: '/routes' },
]

// Material-specific compositions
const materialCompositions: Record<string, { name: string; percentage: number }[]> = {
  Concrete: [
    { name: 'Cement', percentage: 45 },
    { name: 'Aggregate', percentage: 35 },
    { name: 'Sand', percentage: 15 },
    { name: 'Other', percentage: 5 },
  ],
  Steel: [
    { name: 'Iron', percentage: 70 },
    { name: 'Carbon', percentage: 15 },
    { name: 'Chromium', percentage: 10 },
    { name: 'Other', percentage: 5 },
  ],
  Wood: [
    { name: 'Cellulose', percentage: 50 },
    { name: 'Lignin', percentage: 30 },
    { name: 'Moisture', percentage: 15 },
    { name: 'Other', percentage: 5 },
  ],
  Brick: [
    { name: 'Clay', percentage: 55 },
    { name: 'Silica', percentage: 25 },
    { name: 'ite', percentage: 12 },
    { name: 'Other', percentage: 8 },
  ],
}

// Material-specific recommendations
const materialRecommendations: Record<string, { action: string; route: string }> = {
  Concrete: { action: 'Reuse as aggregate', route: 'Local crushing facility' },
  Steel: { action: 'Recycle for scrap metal', route: 'Metal recycling plant' },
  Wood: { action: 'Process for biomass', route: 'Wood processing center' },
  Brick: { action: 'Crush for fill material', route: 'Brick recycling facility' },
}

// Default/fallback data
const getDefaultFingerprint = (material: string = 'Concrete') => ({
  material,
  purity: 75,
  contamination: 'Low',
  reusePotential: 'High',
  composition: materialCompositions[material] || materialCompositions.Concrete,
})

const getDefaultRecommendation = (material: string = 'Concrete') => ({
  action: materialRecommendations[material]?.action || 'Reuse as aggregate',
  route: materialRecommendations[material]?.route || 'Local crushing facility',
  value: 4500,
  co2Saved: 20,
  confidence: 92,
})

const defaultComparison = {
  local: {
    name: 'Green Recyclers Ltd',
    distance: '12 km',
    cost: 2500,
    value: 4500,
    risk: 'Low',
    efficiency: 94,
  },
  alternative: {
    name: 'City Waste Solutions',
    distance: '28 km',
    cost: 3800,
    value: 3200,
    risk: 'Medium',
    efficiency: 78,
  },
}

export default function AnalysisPage() {
  const [loading, setLoading] = useState(true)
  const [materialFingerprint, setMaterialFingerprint] = useState(getDefaultFingerprint())
  const [recommendation, setRecommendation] = useState(getDefaultRecommendation())
  const [comparisonData, setComparisonData] = useState(defaultComparison)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchRecommendation = async () => {
      try {
        // Try to get data from session storage (set by dashboard)
        const storedFingerprint = sessionStorage.getItem('materialFingerprint')
        const storedWasteInput = sessionStorage.getItem('wasteInput')
        
        // Get wasteInput for recommend API call
        let wasteInput = {
          type: 'Concrete' as string,
          quantity: 1.0,
          condition: 'Good',
          location: 'Mumbai',
        }
        
        if (storedWasteInput) {
          wasteInput = JSON.parse(storedWasteInput)
        }

        const materialType = wasteInput.type
        
        // Set initial fingerprint from stored data or wasteInput
        if (storedFingerprint) {
          const fingerprint = JSON.parse(storedFingerprint)
          const purityValue = typeof fingerprint.purity === 'number' 
            ? (fingerprint.purity <= 1 ? Math.round(fingerprint.purity * 100) : fingerprint.purity)
            : 75
          
          setMaterialFingerprint({
            material: fingerprint.material || materialType,
            purity: purityValue,
            contamination: fingerprint.contamination || 'Low',
            reusePotential: fingerprint.reuse_potential || fingerprint.reusePotential || 'High',
            composition: materialCompositions[fingerprint.material || materialType] || materialCompositions.Concrete,
          })
          
          // Set default recommendation based on material
          setRecommendation({
            ...getDefaultRecommendation(fingerprint.material || materialType),
            confidence: purityValue,
          })
        } else {
          // Use wasteInput type for defaults
          setMaterialFingerprint(getDefaultFingerprint(materialType))
          setRecommendation(getDefaultRecommendation(materialType))
        }

        // Call recommend API with WasteInput schema
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000'
        
        const response = await fetch(`${API_BASE_URL}/recommend`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(wasteInput),
        })

        if (response.ok) {
          const data = await response.json()
          
          // Update fingerprint from API response
          if (data.fingerprint) {
            const apiMaterial = data.fingerprint.material || materialType
            const purityValue = typeof data.fingerprint.purity === 'number'
              ? (data.fingerprint.purity <= 1 ? Math.round(data.fingerprint.purity * 100) : data.fingerprint.purity)
              : 75
            
            setMaterialFingerprint({
              material: apiMaterial,
              purity: purityValue,
              contamination: data.fingerprint.contamination || 'Low',
              reusePotential: data.fingerprint.reuse_potential || 'High',
              composition: materialCompositions[apiMaterial] || materialCompositions.Concrete,
            })
          }
          
          if (data.recommendation) {
            const defaultRec = getDefaultRecommendation(data.fingerprint?.material || materialType)
            setRecommendation({
              action: data.recommendation.action || defaultRec.action,
              route: data.route?.best_option?.name || defaultRec.route,
              value: data.estimated_value || defaultRec.value,
              co2Saved: parseInt(data.co2_saved) || defaultRec.co2Saved,
              confidence: data.fingerprint?.purity 
                ? Math.round(data.fingerprint.purity * 100) 
                : 92,
            })
          }
          
          // Map route comparison data
          if (data.route) {
            const bestOption = data.route.best_option
            const altOption = data.route.alternatives?.[0]
            
            if (bestOption) {
              setComparisonData({
                local: {
                  name: bestOption.name || defaultComparison.local.name,
                  distance: bestOption.location || defaultComparison.local.distance,
                  cost: bestOption.cost || defaultComparison.local.cost,
                  value: data.estimated_value || defaultComparison.local.value,
                  risk: 'Low',
                  efficiency: bestOption.efficiency 
                    ? Math.round(bestOption.efficiency * 100) 
                    : 94,
                },
                alternative: altOption ? {
                  name: altOption.name || defaultComparison.alternative.name,
                  distance: altOption.location || defaultComparison.alternative.distance,
                  cost: altOption.cost || defaultComparison.alternative.cost,
                  value: Math.round((data.estimated_value || 4500) * 0.7),
                  risk: 'Medium',
                  efficiency: altOption.efficiency 
                    ? Math.round(altOption.efficiency * 100) 
                    : 78,
                } : defaultComparison.alternative,
              })
            }
          }
        }
      } catch (err) {
        console.error('Failed to fetch recommendation:', err)
        setError('Using cached analysis data')
      } finally {
        setLoading(false)
      }
    }

    fetchRecommendation()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
          <p className="text-lg font-medium">Analyzing material...</p>
          <p className="text-sm text-muted-foreground">Generating recommendations</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold">CircularAI</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* Sidebar */}
      <aside className="hidden lg:block fixed top-0 left-0 z-40 h-full w-52 bg-card border-r border-border">
        <div className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <Recycle className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-xl">CircularAI</span>
          </div>
        </div>

        <nav className="mt-6 px-4 space-y-2">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <div
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                  item.active
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
                {item.active && (
                  <div className="ml-auto w-2 h-2 rounded-full bg-primary" />
                )}
              </div>
            </Link>
          ))}
        </nav>

        <div className="absolute bottom-6 left-4 right-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Theme</span>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-52 pt-20 lg:pt-8 pb-24 lg:pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="flex items-center gap-2 text-primary mb-2">
              <Sparkles className="w-5 h-5" />
              <span className="text-sm font-medium">AI Analysis Complete</span>
            </div>
            <h1 className="text-3xl font-bold mb-2">Material Analysis Results</h1>
            <p className="text-muted-foreground">
              AI-powered insights and recommendations for your construction waste
            </p>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Material Fingerprint Card */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="border-border rounded-3xl overflow-hidden h-full">
                <CardHeader className="border-b border-border bg-gradient-to-r from-emerald-500/10 to-teal-500/10">
                  <CardTitle className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 flex items-center justify-center">
                      <Scale className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <span className="text-lg">Material Fingerprint</span>
                      <p className="text-sm font-normal text-muted-foreground">Detailed composition analysis</p>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  {/* Key Metrics */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-muted/50 rounded-2xl">
                      <p className="text-sm text-muted-foreground mb-1">Material</p>
                      <p className="text-xl font-bold">{materialFingerprint.material}</p>
                    </div>
                    <div className="p-4 bg-muted/50 rounded-2xl">
                      <p className="text-sm text-muted-foreground mb-1">Purity</p>
                      <div className="flex items-center gap-2">
                        <p className="text-xl font-bold">{materialFingerprint.purity}%</p>
                        <Progress value={materialFingerprint.purity} className="flex-1 h-2" />
                      </div>
                    </div>
                  </div>

                  {/* Status Badges */}
                  <div className="flex flex-wrap gap-3">
                    <div className="flex items-center gap-2 px-4 py-2 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 rounded-xl">
                      <AlertTriangle className="w-4 h-4" />
                      <span className="text-sm font-medium">Contamination: {materialFingerprint.contamination}</span>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl">
                      <CheckCircle2 className="w-4 h-4" />
                      <span className="text-sm font-medium">Reuse: {materialFingerprint.reusePotential}</span>
                    </div>
                  </div>

                  {/* Composition Breakdown */}
                  <div>
                    <p className="text-sm font-medium mb-3">Composition Breakdown</p>
                    <div className="space-y-3">
                      {materialFingerprint.composition.map((item, index) => (
                        <div key={index} className="flex items-center gap-3">
                          <span className="text-sm text-muted-foreground w-20">{item.name}</span>
                          <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${item.percentage}%` }}
                              transition={{ delay: 0.3 + index * 0.1, duration: 0.5 }}
                              className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full"
                            />
                          </div>
                          <span className="text-sm font-medium w-10">{item.percentage}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Recommendation Card */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="border-border rounded-3xl overflow-hidden h-full">
                <CardHeader className="border-b border-border bg-gradient-to-r from-cyan-500/10 to-blue-500/10">
                  <CardTitle className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <span className="text-lg">AI Recommendation</span>
                      <p className="text-sm font-normal text-muted-foreground">Optimal processing route</p>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-6 space-y-6">
                  {/* Recommended Action */}
                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-2xl">
                    <div className="flex items-center gap-2 text-primary mb-2">
                      <Recycle className="w-5 h-5" />
                      <span className="font-semibold">Recommended Action</span>
                    </div>
                    <p className="text-2xl font-bold">{recommendation.action}</p>
                    <p className="text-muted-foreground mt-1">{recommendation.route}</p>
                  </div>

                  {/* Value & Impact */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-emerald-500/10 rounded-2xl">
                      <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 mb-1">
                        <TrendingUp className="w-4 h-4" />
                        <span className="text-sm">Value Recovery</span>
                      </div>
                      <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                        ₹{recommendation.value.toLocaleString()}
                      </p>
                    </div>
                    <div className="p-4 bg-teal-500/10 rounded-2xl">
                      <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400 mb-1">
                        <Leaf className="w-4 h-4" />
                        <span className="text-sm">CO₂ Saved</span>
                      </div>
                      <p className="text-2xl font-bold text-teal-600 dark:text-teal-400">
                        {recommendation.co2Saved}%
                      </p>
                    </div>
                  </div>

                  {/* Confidence Score */}
                  <div className="p-4 bg-muted/50 rounded-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">AI Confidence</span>
                      <span className="text-sm font-bold">{recommendation.confidence}%</span>
                    </div>
                    <Progress value={recommendation.confidence} className="h-3 rounded-full" />
                  </div>

                  <Link href="/routes">
                    <Button className="w-full rounded-2xl py-6 gradient-primary">
                      View Route Options
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Comparison Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-6"
          >
            <Card className="border-border rounded-3xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-primary" />
                  Facility Comparison
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 gap-4">
                  {/* Local Option - Recommended */}
                  <div className="relative p-6 bg-primary/5 border-2 border-primary rounded-2xl">
                    <Badge className="absolute -top-3 left-4 bg-primary text-primary-foreground rounded-lg">
                      Recommended
                    </Badge>
                    <h3 className="text-lg font-bold mb-4">{comparisonData.local.name}</h3>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Distance</span>
                        <span className="font-medium">{comparisonData.local.distance}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Processing Cost</span>
                        <span className="font-medium">₹{comparisonData.local.cost.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Value Return</span>
                        <span className="font-bold text-emerald-500">₹{comparisonData.local.value.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Risk Level</span>
                        <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg">
                          {comparisonData.local.risk}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Efficiency</span>
                        <div className="flex items-center gap-2">
                          <Progress value={comparisonData.local.efficiency} className="w-20 h-2" />
                          <span className="font-medium">{comparisonData.local.efficiency}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-border">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Net Benefit</span>
                        <span className="text-xl font-bold text-primary">
                          +₹{(comparisonData.local.value - comparisonData.local.cost).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Alternative Option */}
                  <div className="p-6 bg-muted/30 border border-border rounded-2xl">
                    <h3 className="text-lg font-bold mb-4">{comparisonData.alternative.name}</h3>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Distance</span>
                        <span className="font-medium">{comparisonData.alternative.distance}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Processing Cost</span>
                        <span className="font-medium">₹{comparisonData.alternative.cost.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Value Return</span>
                        <span className="font-bold">₹{comparisonData.alternative.value.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Risk Level</span>
                        <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 rounded-lg">
                          {comparisonData.alternative.risk}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Efficiency</span>
                        <div className="flex items-center gap-2">
                          <Progress value={comparisonData.alternative.efficiency} className="w-20 h-2" />
                          <span className="font-medium">{comparisonData.alternative.efficiency}%</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-4 border-t border-border">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Net Benefit</span>
                        <span className="text-xl font-bold text-muted-foreground">
                          -₹{(comparisonData.alternative.cost - comparisonData.alternative.value).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 glass border-t border-border">
        <div className="flex items-center justify-around h-16">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <div className={`flex flex-col items-center gap-1 px-4 py-2 ${
                item.active ? 'text-primary' : 'text-muted-foreground'
              }`}>
                <item.icon className="w-5 h-5" />
                <span className="text-xs">{item.label}</span>
              </div>
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
