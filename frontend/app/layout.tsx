import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import Header from '@/components/Header'
import { BottomNav } from '@/components/layout/BottomNav'
import { Onboarding } from '@/components/Onboarding'
import { AuthProvider } from '@/components/AuthProvider'
import { ToastProvider } from '@/components/ui/Toast'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'),
  title: 'ScoreVision - Acompanhe futebol em tempo real',
  description: 'Plataforma de monitoramento de futebol com placares ao vivo, estatísticas, escalações e análises inteligentes.',
  keywords: 'futebol, placar, ao vivo, estatísticas, Brasileirão, Premier League, Champions League',
  authors: [{ name: 'ScoreVision' }],
  openGraph: {
    title: 'ScoreVision - Acompanhe futebol em tempo real',
    description: 'Plataforma de monitoramento de futebol com placares ao vivo, estatísticas, escalações e análises inteligentes.',
    type: 'website',
    locale: 'pt_BR',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'ScoreVision - Acompanhe futebol em tempo real',
    description: 'Plataforma de monitoramento de futebol com placares ao vivo, estatísticas, escalações e análises inteligentes.',
  },
  manifest: '/manifest.json',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Sem maximum-scale/user-scalable=no: preserva o zoom de acessibilidade
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0B2A4A' },
    { color: '#F8FAFC' },
  ],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider>
          <AuthProvider>
          <ToastProvider>
          <Header />
          <div className="pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-[calc(6rem+env(safe-area-inset-bottom))]">{children}</div>
          <BottomNav />
          <Onboarding />
          </ToastProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
