import type { ReactNode } from 'react'
import { Suspense } from 'react'
import { mockLeagues } from '@/lib/mock/data'

export function generateStaticParams() {
  return mockLeagues.map((l) => ({ id: String(l.id) }))
}

export default function LigaLayout({ children }: { children: ReactNode }) {
  return <Suspense>{children}</Suspense>
}
