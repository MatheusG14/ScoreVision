import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'Buscar - ScoreVision',
  description: 'Busque por times, jogadores e campeonatos no ScoreVision',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0ea5e9',
}

export default function SearchLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
