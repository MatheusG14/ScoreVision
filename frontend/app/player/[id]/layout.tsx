import type { ReactNode } from 'react'

// Sem dados mock de jogadores — a página depende do backend.
// Geramos shells para ids genéricos; sem backend a página
// mostra estado de erro/vazio no cliente.
export function generateStaticParams() {
  return Array.from({ length: 30 }, (_, i) => ({ id: String(i + 1) }))
}

export default function PlayerLayout({ children }: { children: ReactNode }) {
  return children
}
