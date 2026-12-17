import type { ReactNode } from 'react'
import { staticIds } from '@/lib/staticParams'

// Sem dados mock de jogadores — a página depende do backend.
// Geramos shells para ids genéricos; fora da faixa cai no 404 estático.
export function generateStaticParams() {
  return staticIds(100)
}

export default function PlayerLayout({ children }: { children: ReactNode }) {
  return children
}
