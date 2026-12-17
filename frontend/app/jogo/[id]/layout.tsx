import type { ReactNode } from 'react'
import { mockMatchesHoje } from '@/lib/mock/data'

// Export estático (Firebase Hosting): gera shells para os jogos do mock.
// Com backend real, ids fora desta lista caem no 404 estático.
export function generateStaticParams() {
  return mockMatchesHoje.map((m) => ({ id: String(m.id) }))
}

export default function JogoLayout({ children }: { children: ReactNode }) {
  return children
}
