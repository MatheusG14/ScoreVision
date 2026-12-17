'use client'

import { ClassificacaoView } from '@/components/ClassificacaoView'

export default function ClassificacaoLigaPage({ params }: { params: { ligaId: string } }) {
  const id = parseInt(params.ligaId)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      <main className="container mx-auto max-w-5xl px-4 py-4">
        <h1 className="mb-4 text-xl font-bold text-gray-900 dark:text-white">Classificação</h1>
        <ClassificacaoView ligaId={isNaN(id) ? undefined : id} />
      </main>
    </div>
  )
}
