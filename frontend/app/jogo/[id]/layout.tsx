import type { ReactNode } from 'react'
import { staticIds } from '@/lib/staticParams'

// Export estático (Firebase Hosting): shells para ids de jogo.
// A página busca os dados reais na API no cliente.
export function generateStaticParams() {
  return staticIds(100)
}

export default function JogoLayout({ children }: { children: ReactNode }) {
  return children
}
