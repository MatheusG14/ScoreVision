'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { ClassificacaoView } from '@/components/ClassificacaoView'

function Conteudo() {
  const params = useSearchParams()
  const liga = params.get('liga')
  return <ClassificacaoView ligaId={liga ? parseInt(liga) : undefined} />
}

export default function ClassificacoesPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      <main className="container mx-auto max-w-5xl px-4 py-4">
        <h1 className="mb-4 text-xl font-bold text-gray-900 dark:text-white">Classificações</h1>
        <Suspense fallback={null}>
          <Conteudo />
        </Suspense>
      </main>
    </div>
  )
}
