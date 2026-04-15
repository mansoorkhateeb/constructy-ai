'use client'

import { useMemo } from 'react'
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useScroll,
} from 'framer-motion'
import Link from 'next/link'
import {
  Recycle,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Boxes,
  Store,
  Rocket,
  Stars,
  GaugeCircle,
  ScanLine,
  Workflow,
  Landmark,
  Orbit,
  MousePointer2,
  Briefcase,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { Card, CardContent } from '@/components/ui/card'

const features = [
  {
    icon: Workflow,
    title: '30s Batch Workflow',
    description: 'Tap, classify, verify, and publish with zero clutter. Built for live demos.',
    color: 'from-cyan-400 via-teal-400 to-emerald-500',
  },
  {
    icon: GaugeCircle,
    title: 'Realistic Decision Engine',
    description: 'Practical reuse/recycle/dispose recommendations with transparent value logic.',
    color: 'from-emerald-500 via-cyan-500 to-sky-500',
  },
  {
    icon: ShieldCheck,
    title: 'Optional DPP + Web3',
    description: 'Compliance mode adds traceable DPP records without slowing core operations.',
    color: 'from-blue-500 via-violet-500 to-fuchsia-500',
  },
]

const stats = [
  { value: '30s', label: 'Batch Creation' },
  { value: '3x', label: 'Faster Demo Flow' },
  { value: '∞', label: 'Hackathon Vibes' },
]

export default function LandingPage() {
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 20, mass: 0.4 })
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 20, mass: 0.4 })

  const heroRotateY = useTransform(smoothX, [-0.5, 0.5], [-10, 10])
  const heroRotateX = useTransform(smoothY, [-0.5, 0.5], [8, -8])
  const heroGlowX = useTransform(smoothX, [-0.5, 0.5], ['-18%', '18%'])
  const heroGlowY = useTransform(smoothY, [-0.5, 0.5], ['-12%', '12%'])

  const { scrollYProgress } = useScroll()
  const featureY = useTransform(scrollYProgress, [0, 0.45], [90, 0])
  const featureOpacity = useTransform(scrollYProgress, [0.05, 0.22], [0.25, 1])
  const ctaScale = useTransform(scrollYProgress, [0.42, 0.74], [0.93, 1])
  const ctaRotate = useTransform(scrollYProgress, [0.42, 0.74], [2.2, 0])

  const orbitItems = useMemo(
    () => [
      { icon: Boxes, angle: 12, delay: 0 },
      { icon: Store, angle: 84, delay: 0.2 },
      { icon: ScanLine, angle: 156, delay: 0.4 },
      { icon: Landmark, angle: 228, delay: 0.6 },
      { icon: ShieldCheck, angle: 300, delay: 0.8 },
    ],
    []
  )

  return (
    <div
      className="min-h-screen gradient-bg overflow-hidden noise-overlay"
      onMouseMove={(e) => {
        const nx = e.clientX / window.innerWidth - 0.5
        const ny = e.clientY / window.innerHeight - 0.5
        mouseX.set(nx)
        mouseY.set(ny)
      }}
    >
      <motion.div className="pointer-events-none absolute -top-16 -left-16 w-64 h-64 bg-cyan-400/25 mesh-orb" style={{ x: heroGlowX, y: heroGlowY }} />
      <motion.div className="pointer-events-none absolute top-32 -right-12 w-72 h-72 bg-emerald-400/20 mesh-orb" style={{ x: useTransform(smoothX, [-0.5, 0.5], ['8%', '-8%']), y: useTransform(smoothY, [-0.5, 0.5], ['10%', '-10%']) }} />
      <motion.div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 w-[40rem] h-[18rem] bg-blue-500/20 blur-3xl rounded-full" style={{ y: useTransform(smoothY, [-0.5, 0.5], ['4%', '-4%']) }} />
      <div className="absolute inset-0 grid-backdrop opacity-40 pointer-events-none" />

      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                <Recycle className="w-6 h-6 text-white" />
              </div>
              <span className="font-bold text-lg">RECLAIM-X</span>
            </motion.div>

            <div className="flex items-center gap-4">
              <Link href="/marketplace" className="hidden md:inline text-sm text-muted-foreground hover:text-foreground transition-colors">Marketplace</Link>
              <Link href="/dashboard/seller" className="hidden md:inline text-sm text-muted-foreground hover:text-foreground transition-colors">Seller</Link>
              <Link href="/dashboard/buyer" className="hidden md:inline text-sm text-muted-foreground hover:text-foreground transition-colors">Buyer</Link>
              <Link href="/business-model" className="hidden md:inline text-sm text-muted-foreground hover:text-foreground transition-colors">Business Model</Link>
              <ThemeToggle />
              <Link href="/dashboard">
                <Button variant="outline" size="sm" className="hidden sm:flex">Launch App</Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <section className="relative pt-28 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto relative">
          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-8 items-center">
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/12 border border-primary/30 text-primary mb-6 pulse-border">
                <Stars className="w-4 h-4" />
                <span className="text-sm font-medium">Technotsav Hackathon Build</span>
              </div>
              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black leading-[0.95] tracking-tight mb-5">
                Turn Waste
                <br />
                Into a <span className="aurora-text">Winning Story</span>
              </h1>
              <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mb-8">
                A modern circular economy command center: beautiful UI, rapid batch creation,
                transparent decisions, live marketplace, and optional DPP traceability.
              </p>
              <div className="flex flex-col sm:flex-row items-center gap-3 mb-8">
                <Link href="/dashboard/new-batch">
                  <Button size="lg" className="text-lg px-8 py-6 rounded-2xl shadow-xl shadow-primary/30">
                    Start New Batch
                    <Rocket className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
                <Link href="/dashboard">
                  <Button variant="outline" size="lg" className="text-lg px-8 py-6 rounded-2xl glass">
                    Explore Dashboard
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
                <Link href="/business-model">
                  <Button variant="outline" size="lg" className="text-lg px-8 py-6 rounded-2xl glass">
                    Business Model
                    <Briefcase className="ml-2 w-5 h-5" />
                  </Button>
                </Link>
              </div>
              <div className="grid grid-cols-3 gap-3 max-w-xl">
                {stats.map((stat) => (
                  <Card key={stat.label} className="frost-card rounded-2xl interactive-tilt">
                    <CardContent className="p-4">
                      <p className="text-2xl sm:text-3xl font-extrabold text-primary">{stat.value}</p>
                      <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15, duration: 0.8 }}
              style={{ rotateY: heroRotateY, rotateX: heroRotateX, transformPerspective: 1200 }}
              className="relative"
            >
              <Card className="frost-card rounded-[2rem] p-1 interactive-tilt relative overflow-hidden">
                <motion.div
                  className="absolute -inset-24 bg-gradient-to-r from-cyan-400/20 via-emerald-400/20 to-blue-500/20 blur-3xl"
                  style={{ x: useTransform(smoothX, [-0.5, 0.5], [-40, 40]), y: useTransform(smoothY, [-0.5, 0.5], [-36, 36]) }}
                />
                <CardContent className="p-5 sm:p-6 space-y-4 relative z-10">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Live Control Panel</p>
                      <p className="font-semibold">RECLAIM-X Command Deck</p>
                    </div>
                    <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
                      <Recycle className="w-5 h-5 text-white" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { icon: Boxes, label: 'Batch Flow', value: '30 sec ready' },
                      { icon: Store, label: 'Marketplace', value: 'OLX mode' },
                      { icon: ScanLine, label: 'QR Payload', value: 'Scannable' },
                      { icon: Landmark, label: 'DPP', value: 'Mock web3 ready' },
                    ].map((item) => (
                      <motion.div
                        key={item.label}
                        className="rounded-2xl border border-border/70 bg-muted/40 p-3"
                        style={{
                          x: useTransform(smoothX, [-0.5, 0.5], [-6, 6]),
                          y: useTransform(smoothY, [-0.5, 0.5], [-5, 5]),
                        }}
                      >
                        <div className="flex items-center gap-2 text-primary mb-1">
                          <item.icon className="w-4 h-4" />
                          <span className="text-xs font-semibold">{item.label}</span>
                        </div>
                        <p className="text-sm font-medium">{item.value}</p>
                      </motion.div>
                    ))}
                  </div>
                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">
                    <span className="font-semibold text-emerald-500">Demo pitch tip:</span> open with this landing page, then show
                    batch-to-marketplace in one flow.
                  </div>
                </CardContent>
              </Card>

              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <motion.div className="relative w-[20rem] h-[20rem]" animate={{ rotate: 360 }} transition={{ duration: 26, repeat: Infinity, ease: 'linear' }}>
                  {orbitItems.map((o) => (
                    <motion.div
                      key={o.angle}
                      className="absolute left-1/2 top-1/2"
                      style={{ transform: `rotate(${o.angle}deg) translateX(9rem)` }}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 0.9 }}
                      transition={{ delay: o.delay }}
                    >
                      <div className="w-9 h-9 rounded-xl bg-card/70 border border-border/70 backdrop-blur flex items-center justify-center">
                        <o.icon className="w-4 h-4 text-primary" />
                      </div>
                    </motion.div>
                  ))}
                </motion.div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <motion.section className="py-12 px-4 sm:px-6 lg:px-8" style={{ y: featureY, opacity: featureOpacity }}>
        <div className="max-w-7xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">Why this UI hits differently</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Bold visuals, clear workflows, and high-confidence storytelling for judges and users.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -8, scale: 1.025 }}
                className="relative group interactive-tilt"
              >
                <motion.div
                  className="frost-card rounded-3xl p-8 h-full hover:border-primary/50 transition-colors"
                  whileInView={{ rotateX: [6, 0], rotateY: [-4, 0] }}
                  transition={{ duration: 0.6, delay: index * 0.06 }}
                >
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-r ${feature.color} flex items-center justify-center mb-6`}>
                    <feature.icon className="w-7 h-7 text-white" />
                  </div>
                  <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{feature.description}</p>
                </motion.div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      <motion.section className="py-12 px-4 sm:px-6 lg:px-8" style={{ scale: ctaScale, rotateX: ctaRotate }}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} className="max-w-4xl mx-auto">
          <div className="relative overflow-hidden rounded-[2rem] gradient-primary p-8 sm:p-12">
            <motion.div
              className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2"
              animate={{ x: [120, 90, 120], y: [-130, -95, -130] }}
              transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            />

            <div className="relative flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="text-center sm:text-left">
                <div className="flex items-center justify-center sm:justify-start gap-2 mb-3">
                  <Sparkles className="w-6 h-6 text-white/90" />
                  <span className="text-white/90 font-medium">Ready to wow the judges?</span>
                </div>
                <h3 className="text-2xl sm:text-3xl font-bold text-white mb-2">Launch the full modern experience</h3>
                <p className="text-white/80">Start from batch flow or jump straight into OLX marketplace mode.</p>
              </div>

              <Link href="/dashboard/new-batch">
                <Button size="lg" className="bg-white text-primary hover:bg-white/90 rounded-2xl px-8 py-6 text-lg font-semibold">
                  Demo in 30 Seconds
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </motion.section>

      <footer className="py-8 px-4 border-t border-border">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Recycle className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold">RECLAIM-X</span>
            <span className="text-xs text-muted-foreground inline-flex items-center gap-1 ml-2">
              <MousePointer2 className="w-3 h-3" />
              Move mouse for 3D
            </span>
          </div>
          <p className="text-sm text-muted-foreground inline-flex items-center gap-1">
            <Orbit className="w-4 h-4" />
            Built for Technotsav • Circular economy with personality.
          </p>
        </div>
      </footer>
    </div>
  )
}

