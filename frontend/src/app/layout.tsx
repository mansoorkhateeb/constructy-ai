import type { Metadata } from 'next'
import { Inter, Poppins } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/providers/theme-provider'
import { MUIProvider } from '@/components/providers/mui-provider'

const inter = Inter({ subsets: ['latin'] })
const poppins = Poppins({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-poppins' })

export const metadata: Metadata = {
  title: 'Circular Intelligence Platform | Construction Waste',
  description: 'Turn construction waste into value using circular intelligence and AI-powered recommendations',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} ${poppins.variable}`}>
        <ThemeProvider defaultTheme="dark">
          <MUIProvider>{children}</MUIProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
