import type { ReactNode } from 'react'
import { Suspense } from 'react'
import { staticIds } from '@/lib/staticParams'

export function generateStaticParams() {
  return staticIds(60)
}

export default function LigaLayout({ children }: { children: ReactNode }) {
  return <Suspense>{children}</Suspense>
}
