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
        typography: {
          fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
          h1: {
            fontFamily: '"Poppins", "Inter", sans-serif',
            fontWeight: 700,
            letterSpacing: '-0.03em',
          },
          h2: {
            fontFamily: '"Poppins", "Inter", sans-serif',
            fontWeight: 700,
            letterSpacing: '-0.025em',
          },
          h3: {
            fontFamily: '"Poppins", "Inter", sans-serif',
            fontWeight: 700,
            letterSpacing: '-0.02em',
          },
          h4: {
            fontFamily: '"Poppins", "Inter", sans-serif',
            fontWeight: 800,
            letterSpacing: '-0.02em',
          },
          h5: {
            fontFamily: '"Poppins", "Inter", sans-serif',
            fontWeight: 700,
            letterSpacing: '-0.015em',
          },
          h6: {
            fontFamily: '"Poppins", "Inter", sans-serif',
            fontWeight: 700,
          },
          body1: {
            lineHeight: 1.62,
          },
          body2: {
            lineHeight: 1.58,
          },
        },
        palette: {
          mode: theme,
          primary: {
            main: '#249868',
          },
          secondary: {
            main: '#e7a726',
          },
          background:
            theme === 'dark'
              ? {
                  default: '#16211b',
                  paper: '#1d2a22',
                }
              : {
                  default: '#f4fbf5',
                  paper: '#ffffff',
                },
        },
        shape: {
          borderRadius: 16,
        },
        components: {
          MuiCard: {
            styleOverrides: {
              root: {
                border: '1px solid rgba(76, 109, 90, 0.24)',
                backdropFilter: 'blur(10px)',
                boxShadow: '0 10px 28px rgba(24, 48, 33, 0.08)',
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                borderRadius: 14,
                textTransform: 'none',
                fontWeight: 700,
                paddingInline: 16,
              },
            },
          },
          MuiCardHeader: {
            styleOverrides: {
              root: {
                paddingTop: 20,
                paddingBottom: 10,
              },
              title: {
                lineHeight: 1.25,
              },
              subheader: {
                marginTop: 4,
                lineHeight: 1.5,
              },
            },
          },
          MuiCardContent: {
            styleOverrides: {
              root: {
                paddingTop: 8,
                paddingBottom: 22,
              },
            },
          },
          MuiTextField: {
            defaultProps: {
              size: 'small',
            },
          },
          MuiChip: {
            styleOverrides: {
              root: {
                borderRadius: 10,
                fontWeight: 600,
              },
            },
          },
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
