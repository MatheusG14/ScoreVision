'use client'

import Link from 'next/link'

export default function OfflinePage() {
  const handleReload = () => {
    if (typeof window !== 'undefined') {
      window.location.reload()
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 dark:bg-midnight-950 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 font-extrabold text-2xl mb-4">
        📶
      </div>
      <h1 className="mb-2 text-2xl font-bold text-gray-900 dark:text-white">Você está offline</h1>
      <p className="mb-6 text-sm text-gray-600 dark:text-slate-400 max-w-sm">
        Não foi possível conectar à internet. Os dados em cache continuarão disponíveis, e a sincronização em tempo real voltará assim que sua conexão for restabelecida.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={handleReload}
          className="rounded-lg bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700 shadow-sm"
        >
          Tentar Reconectar
        </button>
        <Link
          href="/"
          className="rounded-lg border border-gray-300 dark:border-white/10 px-6 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-midnight-800 transition-colors"
        >
          Ver Dados em Cache
        </Link>
      </div>
    </div>
  )
}
