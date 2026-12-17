import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'Buscar - ScoreVision',
  description: 'Busque por times, jogadores e campeonatos no ScoreVision',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#0B2A4A' },
    { color: '#F8FAFC' },
  ],
}

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
