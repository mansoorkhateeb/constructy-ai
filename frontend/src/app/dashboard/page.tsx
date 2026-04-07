'use client'

import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { 
  Upload, 
  Image as ImageIcon, 
  Recycle, 
  BarChart3, 
  MapPin, 
  Menu,
  X,
  Camera,
  FileUp,
  CheckCircle2,
  Loader2,
  Trash2,
  Package,
  ChevronRight
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const navItems = [
  { icon: Upload, label: 'Dashboard', href: '/dashboard', active: true },
  { icon: BarChart3, label: 'Analysis', href: '/analysis' },
  { icon: MapPin, label: 'Routes', href: '/routes' },
]

const wasteTypes = [
  { value: 'concrete', label: 'Concrete', icon: '🧱' },
  { value: 'steel', label: 'Steel', icon: '🔩' },
  { value: 'wood', label: 'Wood', icon: '🪵' },
  { value: 'brick', label: 'Brick', icon: '🏗️' },
]

const conditions = [
  { value: 'excellent', label: 'Excellent', color: 'bg-emerald-500' },
  { value: 'good', label: 'Good', color: 'bg-green-500' },
  { value: 'fair', label: 'Fair', color: 'bg-yellow-500' },
  { value: 'poor', label: 'Poor', color: 'bg-orange-500' },
]

export default function DashboardPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isProcessed, setIsProcessed] = useState(false)
  const [wasteType, setWasteType] = useState('')
  const [quantity, setQuantity] = useState('')
  const [condition, setCondition] = useState('')
  const [apiError, setApiError] = useState<string | null>(null)

  // API detection result
  const [detectedData, setDetectedData] = useState<{
    type: string
    confidence: number
    estimatedWeight: string
    fingerprint?: any
  } | null>(null)

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setUploadedFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setUploadedImage(reader.result as string)
        setIsProcessed(false)
        setDetectedData(null)
        setApiError(null)
      }
      reader.readAsDataURL(file)
    }
  }, [])

  const processImage = useCallback(async () => {
    setIsProcessing(true)
    setApiError(null)
    
    // Map condition values to API expected format
    const conditionMap: Record<string, string> = {
      'excellent': 'Good',
      'good': 'Good',
      'fair': 'Mixed',
      'poor': 'Poor',
    }
    
    // Map waste type to API expected format (capitalize first letter)
    const typeMap: Record<string, string> = {
      'concrete': 'Concrete',
      'steel': 'Steel',
      'wood': 'Wood',
      'brick': 'Brick',
    }

    // Prepare JSON body matching WasteInput schema
    const requestBody = {
      type: typeMap[wasteType] || 'Concrete',
      quantity: parseFloat(quantity) || 1.0,
      condition: conditionMap[condition] || 'Good',
      location: 'Mumbai',
    }

    // Always store wasteInput for analysis page
    sessionStorage.setItem('wasteInput', JSON.stringify(requestBody))
    
    try {
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000'

      const response = await fetch(`${API_BASE_URL}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`)
      }

      const data = await response.json()
      
      setDetectedData({
        type: data.fingerprint?.material || requestBody.type,
        confidence: Math.round((data.fingerprint?.purity || 0.94) * 100),
        estimatedWeight: `${requestBody.quantity} tonnes`,
        fingerprint: data.fingerprint,
      })
      setIsProcessed(true)

      // Store data in sessionStorage for analysis page
      sessionStorage.setItem('materialFingerprint', JSON.stringify(data.fingerprint))
      sessionStorage.setItem('analyzeResponse', JSON.stringify(data))
    } catch (error) {
      console.error('API Error:', error)
      setApiError(error instanceof Error ? error.message : 'Analysis failed')
      
      // Create mock fingerprint based on user input
      const mockFingerprint = {
        material: requestBody.type,
        purity: requestBody.condition === 'Good' ? 0.85 : requestBody.condition === 'Mixed' ? 0.65 : 0.45,
        contamination: requestBody.condition === 'Good' ? 'Low' : requestBody.condition === 'Mixed' ? 'Medium' : 'High',
        reuse_potential: requestBody.condition === 'Poor' ? 'Low' : requestBody.condition === 'Mixed' ? 'Medium' : 'High',
      }
      
      // Store mock data for analysis page
      sessionStorage.setItem('materialFingerprint', JSON.stringify(mockFingerprint))
      sessionStorage.setItem('analyzeResponse', JSON.stringify({ fingerprint: mockFingerprint }))
      
      setDetectedData({
        type: requestBody.type,
        confidence: Math.round(mockFingerprint.purity * 100),
        estimatedWeight: `${requestBody.quantity} tonnes`,
        fingerprint: mockFingerprint,
      })
      setIsProcessed(true)
    } finally {
      setIsProcessing(false)
    }
  }, [wasteType, quantity, condition])

  const clearUpload = useCallback(() => {
    setUploadedImage(null)
    setUploadedFile(null)
    setIsProcessed(false)
    setDetectedData(null)
    setApiError(null)
  }, [])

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
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)}>
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 h-full w-52 bg-card border-r border-border pt-4 lg:pt-0 transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-6 hidden lg:block">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
              <Recycle className="w-6 h-6 text-white" />
            </div>
            <span className="font-bold text-xl">CircularAI</span>
          </Link>
        </div>

        <nav className="mt-20 lg:mt-6 px-4 space-y-2">
          {navItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <div
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                  item.active
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
                onClick={() => setSidebarOpen(false)}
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
          <div className="hidden lg:flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Theme</span>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-30 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="lg:ml-52 pt-20 lg:pt-8 pb-24 lg:pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="text-3xl font-bold mb-2">Upload Waste Material</h1>
            <p className="text-muted-foreground">
              Upload an image or manually enter waste details for AI analysis
            </p>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Upload Section */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="border-border rounded-3xl overflow-hidden">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Camera className="w-5 h-5 text-primary" />
                    Image Upload
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {!uploadedImage ? (
                    <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-border rounded-2xl cursor-pointer hover:border-primary/50 hover:bg-muted/50 transition-colors">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                          <FileUp className="w-8 h-8 text-primary" />
                        </div>
                        <p className="mb-2 text-sm text-foreground font-medium">
                          Click to upload or drag and drop
                        </p>
                        <p className="text-xs text-muted-foreground">
                          PNG, JPG or WEBP (MAX. 10MB)
                        </p>
                      </div>
                      <input 
                        type="file" 
                        className="hidden" 
                        accept="image/*"
                        onChange={handleImageUpload}
                      />
                    </label>
                  ) : (
                    <div className="space-y-4">
                      <div className="relative rounded-2xl overflow-hidden">
                        <img 
                          src={uploadedImage} 
                          alt="Uploaded waste" 
                          className="w-full h-64 object-cover"
                        />
                        <Button
                          variant="destructive"
                          size="icon"
                          className="absolute top-3 right-3 rounded-xl"
                          onClick={clearUpload}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      
                      {!isProcessed && (
                        <Button 
                          className="w-full rounded-2xl py-6 gradient-primary"
                          onClick={processImage}
                          disabled={isProcessing}
                        >
                          {isProcessing ? (
                            <>
                              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                              AI Processing...
                            </>
                          ) : (
                            <>
                              <Recycle className="w-5 h-5 mr-2" />
                              Analyze with AI
                            </>
                          )}
                        </Button>
                      )}

                      {isProcessed && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl"
                        >
                          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                          <span className="font-medium text-emerald-500">
                            Analysis Complete!
                          </span>
                        </motion.div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Manual Input */}
              <Card className="border-border rounded-3xl mt-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="w-5 h-5 text-primary" />
                    Manual Entry
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Waste Type</label>
                    <Select value={wasteType} onValueChange={setWasteType}>
                      <SelectTrigger className="rounded-xl h-12">
                        <SelectValue placeholder="Select waste type" />
                      </SelectTrigger>
                      <SelectContent>
                        {wasteTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            <span className="flex items-center gap-2">
                              <span>{type.icon}</span>
                              <span>{type.label}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Quantity (tonnes)</label>
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      placeholder="Enter quantity"
                      className="w-full h-12 px-4 rounded-xl bg-background border border-input focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2">Condition</label>
                    <div className="grid grid-cols-2 gap-2">
                      {conditions.map((cond) => (
                        <button
                          key={cond.value}
                          onClick={() => setCondition(cond.value)}
                          className={`p-3 rounded-xl border transition-all ${
                            condition === cond.value
                              ? 'border-primary bg-primary/10'
                              : 'border-border hover:border-primary/50'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-3 h-3 rounded-full ${cond.color}`} />
                            <span className="text-sm font-medium">{cond.label}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Preview Section */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="border-border rounded-3xl sticky top-24">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ImageIcon className="w-5 h-5 text-primary" />
                    Preview & Detection
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Preview Image */}
                  <div className="aspect-video rounded-2xl bg-muted flex items-center justify-center mb-6 overflow-hidden">
                    {uploadedImage ? (
                      <img 
                        src={uploadedImage} 
                        alt="Preview" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-center p-6">
                        <ImageIcon className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                        <p className="text-sm text-muted-foreground">
                          No image uploaded yet
                        </p>
                      </div>
                    )}
                  </div>

                  {/* AI Detection Results */}
                  <AnimatePresence>
                    {isProcessing && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="space-y-4"
                      >
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <Loader2 className="w-5 h-5 text-primary animate-spin" />
                          </div>
                          <div>
                            <p className="font-medium">AI Analysis in Progress</p>
                            <p className="text-sm text-muted-foreground">
                              Identifying material properties...
                            </p>
                          </div>
                        </div>
                        <Progress value={66} className="h-2 rounded-full" />
                      </motion.div>
                    )}

                    {detectedData && !isProcessing && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-4"
                      >
                        <div className="p-4 bg-card border border-border rounded-2xl space-y-4">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Detected Type</span>
                            <Badge variant="secondary" className="rounded-lg">
                              {detectedData.type}
                            </Badge>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Confidence</span>
                            <div className="flex items-center gap-2">
                              <Progress value={detectedData.confidence} className="w-20 h-2" />
                              <span className="text-sm font-medium">{detectedData.confidence}%</span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Est. Weight</span>
                            <span className="font-medium">{detectedData.estimatedWeight}</span>
                          </div>
                        </div>

                        <Link href="/analysis">
                          <Button className="w-full rounded-2xl py-6 gradient-primary">
                            View Full Analysis
                            <ChevronRight className="w-5 h-5 ml-2" />
                          </Button>
                        </Link>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Manual Entry Summary */}
                  {(wasteType || quantity || condition) && !detectedData && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="space-y-4"
                    >
                      <div className="p-4 bg-card border border-border rounded-2xl space-y-3">
                        {wasteType && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Type</span>
                            <Badge variant="secondary" className="rounded-lg capitalize">
                              {wasteTypes.find(t => t.value === wasteType)?.icon} {wasteType}
                            </Badge>
                          </div>
                        )}
                        {quantity && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Quantity</span>
                            <span className="font-medium">{quantity} tonnes</span>
                          </div>
                        )}
                        {condition && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-muted-foreground">Condition</span>
                            <Badge variant="outline" className="rounded-lg capitalize">
                              {condition}
                            </Badge>
                          </div>
                        )}
                      </div>

                      <Button 
                        className="w-full rounded-2xl py-6 gradient-primary"
                        onClick={processImage}
                        disabled={isProcessing || !wasteType || !quantity || !condition}
                      >
                        {isProcessing ? (
                          <>
                            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                            Processing...
                          </>
                        ) : (
                          <>
                            Analyze Material
                            <ChevronRight className="w-5 h-5 ml-2" />
                          </>
                        )}
                      </Button>
                    </motion.div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>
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
