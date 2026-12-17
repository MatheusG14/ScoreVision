import type { ReactNode } from 'react'
import { mockLeagues } from '@/lib/mock/data'

export function generateStaticParams() {
  return mockLeagues.map((l) => ({ ligaId: String(l.id) }))
}

export default function ClassificacaoLigaLayout({ children }: { children: ReactNode }) {
  return children
}
