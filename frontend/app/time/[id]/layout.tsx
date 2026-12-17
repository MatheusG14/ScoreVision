import type { ReactNode } from 'react'
import { staticIds } from '@/lib/staticParams'

export function generateStaticParams() {
  return staticIds(100)
}

export default function TimeLayout({ children }: { children: ReactNode }) {
  return children
}
