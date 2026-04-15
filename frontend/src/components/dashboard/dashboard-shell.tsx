'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BarChart3,
  LayoutGrid,
  PlusCircle,
  Store,
  Tags,
  User,
  Menu,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/ui/theme-toggle'
import { cn } from '@/lib/utils'

type NavItem = {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
}

const nav: NavItem[] = [
  { href: '/dashboard', label: 'Overview', icon: LayoutGrid },
  { href: '/dashboard/new-batch', label: 'Create batch', icon: PlusCircle },
  { href: '/dashboard/seller', label: 'Listings', icon: Tags },
  { href: '/dashboard/buyer', label: 'Buyer tools', icon: User },
  { href: '/marketplace', label: 'Marketplace', icon: Store },
  { href: '/analysis', label: 'Analysis', icon: BarChart3 },
]

function getTitle(pathname: string) {
  const exact = nav.find((i) => i.href === pathname)
  if (exact) return exact.label
  if (pathname.startsWith('/dashboard/new-batch')) return 'Create batch'
  if (pathname.startsWith('/dashboard/seller')) return 'Listings'
  if (pathname.startsWith('/dashboard/buyer')) return 'Buyer tools'
  if (pathname.startsWith('/dashboard')) return 'Dashboard'
  return 'Technotsav'
}

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  const title = useMemo(() => getTitle(pathname), [pathname])

  const NavLinks = ({ onNavigate }: { onNavigate?: () => void }) => (
    <nav className="space-y-1.5">
      {nav.map((item) => {
        const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
        const Icon = item.icon
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold transition-smooth',
              active
                ? 'bg-primary/10 text-foreground border border-primary/20'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
            )}
          >
            <Icon className={cn('h-4 w-4', active ? 'text-primary' : 'text-muted-foreground')} />
            <span className="truncate">{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen gradient-bg noise-overlay">
      <div className="flex">
        {/* Desktop sidebar */}
          <aside className="hidden lg:flex lg:w-72 lg:flex-col lg:gap-7 lg:border-r lg:border-border lg:bg-card/35 lg:backdrop-blur-xl">
          <div className="px-5 pt-7">
            <Link href="/" className="flex items-center gap-2 font-bold">
              <div className="h-9 w-9 rounded-2xl gradient-primary shadow-md shadow-primary/25" />
              <div className="leading-tight">
                <div className="text-sm">Technotsav</div>
                <div className="text-xs text-muted-foreground">Your circular workspace</div>
              </div>
            </Link>
          </div>
          <div className="px-4">
            <NavLinks />
          </div>
          <div className="mt-auto px-4 pb-7">
            <div className="rounded-3xl border border-border bg-card/70 p-4">
              <p className="text-sm font-semibold">Quick action</p>
              <p className="text-xs text-muted-foreground mt-1">
                Ready to move material? Start a batch in under a minute.
              </p>
              <Link href="/dashboard/new-batch" className="block mt-3">
                <Button className="w-full">
                  <PlusCircle className="h-4 w-4 mr-2" />
                  New batch
                </Button>
              </Link>
            </div>
          </div>
        </aside>

        {/* Mobile overlay */}
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setMobileOpen(false)}
              role="presentation"
            />
            <div className="absolute left-0 top-0 h-full w-80 max-w-[85vw] bg-background/95 backdrop-blur-xl border-r border-border p-4">
              <div className="flex items-center justify-between mb-4">
                <Link href="/" className="flex items-center gap-2 font-bold" onClick={() => setMobileOpen(false)}>
                  <div className="h-9 w-9 rounded-2xl gradient-primary" />
                  <span>Technotsav</span>
                </Link>
                <Button variant="ghost" size="icon" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </Button>
              </div>
              <NavLinks onNavigate={() => setMobileOpen(false)} />
            </div>
          </div>
        ) : null}

        {/* Main */}
        <div className="flex-1 min-w-0">
          <header className="sticky top-0 z-40 border-b border-border bg-background/68 backdrop-blur-xl">
            <div className="h-16 px-4 sm:px-7 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open menu"
                >
                  <Menu className="h-5 w-5" />
                </Button>
                <div>
                  <div className="text-sm font-semibold">{title}</div>
                  <div className="text-xs text-muted-foreground hidden sm:block">
                    Built for real teams, real pickups, and less friction.
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link href="/dashboard/new-batch" className="hidden sm:block">
                  <Button variant="outline" className="bg-background/70">
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Create batch
                  </Button>
                </Link>
                <ThemeToggle />
              </div>
            </div>
          </header>

          <main className="px-4 sm:px-7 py-7 sm:py-9">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}
