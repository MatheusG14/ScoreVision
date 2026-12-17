import type { ReactNode } from 'react'
import { staticIds } from '@/lib/staticParams'

export function generateStaticParams() {
  return staticIds(60, 'ligaId')
}

export default function ClassificacaoLigaLayout({ children }: { children: ReactNode }) {
  return children
}
