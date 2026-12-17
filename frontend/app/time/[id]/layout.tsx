import type { ReactNode } from 'react'
import { mockTeams } from '@/lib/mock/data'

export function generateStaticParams() {
  return Object.keys(mockTeams).map((id) => ({ id }))
}

export default function TimeLayout({ children }: { children: ReactNode }) {
  return children
}
