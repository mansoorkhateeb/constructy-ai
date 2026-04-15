'use client'

import { ReactNode, useMemo } from 'react'
import { CssBaseline, ThemeProvider as MuiThemeProvider, createTheme } from '@mui/material'
import { useTheme } from '@/components/providers/theme-provider'

interface MUIProviderProps {
  children: ReactNode
}

export function MUIProvider({ children }: MUIProviderProps) {
  const { theme } = useTheme()

  const muiTheme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: theme,
          primary: {
            main: '#0ea371',
          },
          secondary: {
            main: '#1595b8',
          },
          background:
            theme === 'dark'
              ? {
                  default: '#0b1220',
                  paper: '#131d2d',
                }
              : {
                  default: '#f4fbfd',
                  paper: '#ffffff',
                },
        },
        shape: {
          borderRadius: 14,
        },
      }),
    [theme]
  )

  return (
    <MuiThemeProvider theme={muiTheme}>
      <CssBaseline />
      {children}
    </MuiThemeProvider>
  )
}
