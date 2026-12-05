'use client'

import * as React from 'react'

type Theme = 'dark' | 'light'

interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const ThemeContext = React.createContext<ThemeContextType | undefined>(undefined)

interface ThemeProviderProps {
  children: React.ReactNode
  defaultTheme?: Theme
}

export function ThemeProvider({ children, defaultTheme = 'dark' }: ThemeProviderProps) {
  const [theme, setTheme] = React.useState<Theme>(defaultTheme)
  const [mounted, setMounted] = React.useState(false)

  const safeLocalStorageSet = React.useCallback((key: string, value: string) => {
    try {
      localStorage.setItem(key, value)
    } catch {
      // Keep theme switching resilient if browser storage is unavailable/full.
    }
  }, [])

  React.useEffect(() => {
    setMounted(true)
    let stored: Theme | null = null
    try {
      stored = localStorage.getItem('theme') as Theme | null
    } catch {
      stored = null
    }
    if (stored) {
      setTheme(stored)
    }
  }, [])

  React.useEffect(() => {
    if (mounted) {
      const root = window.document.documentElement
      root.classList.remove('light', 'dark')
      root.classList.add(theme)
      safeLocalStorageSet('theme', theme)
    }
  }, [theme, mounted, safeLocalStorageSet])

  const toggleTheme = React.useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  const value = React.useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, toggleTheme]
  )

  return (
    <ThemeContext.Provider value={value}>
      <div className={mounted ? theme : 'dark'}>
        {children}
      </div>
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = React.useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
