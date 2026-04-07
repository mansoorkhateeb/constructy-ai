'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { 
  Recycle, 
  BarChart3, 
  MapPin, 
  Upload,
  Star,
  Navigation,
  Phone,
  Clock,
  Truck,
  CheckCircle2,
  ChevronRight,
  Filter,
  ArrowUpDown,
  Loader2
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ThemeToggle } from '@/components/ui/theme-toggle'

const navItems = [
  { icon: Upload, label: 'Dashboard', href: '/dashboard' },
  { icon: BarChart3, label: 'Analysis', href: '/analysis' },
  { icon: MapPin, label: 'Routes', href: '/routes', active: true },
]

// Facility type
interface Facility {
  id: number
  name: string
  type: string
  distance: string
  efficiency: number
  rating: number
  reviews: number
  acceptedMaterials: string[]
  processingTime: string
  contact: string
  recommended: boolean
  priceRange: string
  certifications: string[]
}

// Default/fallback facilities data
const defaultFacilities: Facility[] = [
  {
    id: 1,
    name: 'Green Recyclers Ltd',
    type: 'Crushing Facility',
    distance: '12 km',
    efficiency: 94,
    rating: 4.8,
    reviews: 127,
    acceptedMaterials: ['Concrete', 'Brick', 'Stone'],
    processingTime: '2-3 days',
    contact: '+91 98765 43210',
    recommended: true,
    priceRange: '₹2,000 - ₹3,500',
    certifications: ['ISO 14001', 'Green Certified'],
  },
  {
    id: 2,
    name: 'EcoSteel Industries',
    type: 'Metal Recycling',
    distance: '18 km',
    efficiency: 89,
    rating: 4.5,
    reviews: 89,
    acceptedMaterials: ['Steel', 'Iron', 'Aluminum'],
    processingTime: '1-2 days',
    contact: '+91 98765 43211',
    recommended: false,
    priceRange: '₹3,000 - ₹5,000',
    certifications: ['ISO 9001'],
  },
  {
    id: 3,
    name: 'WoodCycle Hub',
    type: 'Wood Processing',
    distance: '8 km',
    efficiency: 91,
    rating: 4.6,
    reviews: 64,
    acceptedMaterials: ['Wood', 'Timber', 'Plywood'],
    processingTime: '3-4 days',
    contact: '+91 98765 43212',
    recommended: false,
    priceRange: '₹1,500 - ₹2,500',
    certifications: ['FSC Certified'],
  },
  {
    id: 4,
    name: 'City Waste Solutions',
    type: 'Multi-Material Facility',
    distance: '28 km',
    efficiency: 78,
    rating: 4.2,
    reviews: 203,
    acceptedMaterials: ['Concrete', 'Steel', 'Wood', 'Brick'],
    processingTime: '4-5 days',
    contact: '+91 98765 43213',
    recommended: false,
    priceRange: '₹2,500 - ₹4,000',
    certifications: ['ISO 14001'],
  },
  {
    id: 5,
    name: 'BrickRenew Center',
    type: 'Brick Recycling',
    distance: '15 km',
    efficiency: 86,
    rating: 4.4,
    reviews: 45,
    acceptedMaterials: ['Brick', 'Concrete Blocks', 'Tiles'],
    processingTime: '2-3 days',
    contact: '+91 98765 43214',
    recommended: false,
    priceRange: '₹1,800 - ₹3,000',
    certifications: ['Green Building Council'],
  },
]

export default function RoutesPage() {
  const [sortBy, setSortBy] = useState('recommended')
  const [selectedFacility, setSelectedFacility] = useState<number | null>(1)
  const [facilities, setFacilities] = useState<Facility[]>(defaultFacilities)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchRecyclers = async () => {
      try {
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000'
        
        const response = await fetch(`${API_BASE_URL}/recyclers`)
        
        if (response.ok) {
          const data = await response.json()
          if (Array.isArray(data) && data.length > 0) {
            setFacilities(data)
          }
        }
      } catch (err) {
        console.error('Failed to fetch recyclers:', err)
        setError('Using cached facility data')
      } finally {
        setLoading(false)
      }
    }

    fetchRecyclers()
  }, [])

  const sortedFacilities = [...facilities].sort((a, b) => {
    if (sortBy === 'recommended') {
      if (a.recommended && !b.recommended) return -1
      if (!a.recommended && b.recommended) return 1
      return b.efficiency - a.efficiency
    }
    if (sortBy === 'distance') {
      return parseInt(a.distance) - parseInt(b.distance)
    }
    if (sortBy === 'efficiency') {
      return b.efficiency - a.efficiency
    }
    if (sortBy === 'rating') {
      return b.rating - a.rating
    }
    return 0
  })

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
            <h1 className="text-3xl font-bold mb-2">Recycling Facilities</h1>
            <p className="text-muted-foreground">
              Find the best recycling facilities near you for optimal waste processing
            </p>
          </motion.div>

          {/* Filters */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-wrap items-center gap-3 mb-6"
          >
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <ArrowUpDown className="w-4 h-4" />
              <span>Sort by:</span>
            </div>
            {[
              { value: 'recommended', label: 'Recommended' },
              { value: 'distance', label: 'Distance' },
              { value: 'efficiency', label: 'Efficiency' },
              { value: 'rating', label: 'Rating' },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => setSortBy(option.value)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                  sortBy === option.value
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted hover:bg-muted/80'
                }`}
              >
                {option.label}
              </button>
            ))}
          </motion.div>

          {/* Facilities List */}
          <div className="space-y-4">
            {sortedFacilities.map((facility, index) => (
              <motion.div
                key={facility.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + index * 0.05 }}
              >
                <Card
                  className={`border rounded-3xl overflow-hidden cursor-pointer transition-all hover:shadow-lg ${
                    selectedFacility === facility.id
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'border-border hover:border-primary/50'
                  } ${facility.recommended ? 'bg-primary/5' : ''}`}
                  onClick={() => setSelectedFacility(facility.id)}
                >
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                      {/* Main Info */}
                      <div className="flex-1">
                        <div className="flex items-start gap-3 mb-3">
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                            facility.recommended 
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-500' 
                              : 'bg-muted'
                          }`}>
                            <Truck className={`w-6 h-6 ${facility.recommended ? 'text-white' : 'text-muted-foreground'}`} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-lg font-bold">{facility.name}</h3>
                              {facility.recommended && (
                                <Badge className="bg-primary text-primary-foreground rounded-lg">
                                  <CheckCircle2 className="w-3 h-3 mr-1" />
                                  Recommended
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{facility.type}</p>
                          </div>
                        </div>

                        {/* Tags */}
                        <div className="flex flex-wrap gap-2 mb-4">
                          {facility.acceptedMaterials.map((material) => (
                            <Badge key={material} variant="secondary" className="rounded-lg text-xs">
                              {material}
                            </Badge>
                          ))}
                        </div>

                        {/* Certifications */}
                        <div className="flex flex-wrap gap-2">
                          {facility.certifications.map((cert) => (
                            <span 
                              key={cert} 
                              className="text-xs px-2 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg"
                            >
                              ✓ {cert}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:w-auto">
                        <div className="text-center p-3 bg-muted/50 rounded-xl">
                          <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                            <Navigation className="w-3 h-3" />
                            <span className="text-xs">Distance</span>
                          </div>
                          <p className="font-bold">{facility.distance}</p>
                        </div>
                        <div className="text-center p-3 bg-muted/50 rounded-xl">
                          <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                            <BarChart3 className="w-3 h-3" />
                            <span className="text-xs">Efficiency</span>
                          </div>
                          <p className="font-bold text-primary">{facility.efficiency}%</p>
                        </div>
                        <div className="text-center p-3 bg-muted/50 rounded-xl">
                          <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                            <Star className="w-3 h-3" />
                            <span className="text-xs">Rating</span>
                          </div>
                          <p className="font-bold">{facility.rating}</p>
                          <p className="text-xs text-muted-foreground">({facility.reviews})</p>
                        </div>
                        <div className="text-center p-3 bg-muted/50 rounded-xl">
                          <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">
                            <Clock className="w-3 h-3" />
                            <span className="text-xs">Time</span>
                          </div>
                          <p className="font-bold text-sm">{facility.processingTime}</p>
                        </div>
                      </div>

                      {/* Action */}
                      <div className="flex flex-col gap-2 lg:w-40">
                        <p className="text-sm text-muted-foreground text-center">Price Range</p>
                        <p className="font-bold text-center text-primary">{facility.priceRange}</p>
                        <Button className="w-full rounded-xl gradient-primary">
                          Select
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Map Placeholder */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-8"
          >
            <Card className="border-border rounded-3xl overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  Facility Locations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="aspect-video bg-muted rounded-2xl flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <MapPin className="w-8 h-8 text-primary" />
                    </div>
                    <p className="text-muted-foreground">Interactive map view</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Showing {facilities.length} facilities in your area
                    </p>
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
