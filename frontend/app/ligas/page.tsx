'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { getLeagues, League } from '@/lib/api'
import Escudo from '@/components/Escudo'
import { Chip } from '@/components/ui/Chip'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useFavoritos } from '@/lib/favorites'
import { USE_MOCK, mockLeagues } from '@/lib/mock/data'
import { cn } from '@/lib/utils'

const GRUPOS_CONTINENTE: { id: string; label: string; paises: string[] }[] = [
  { id: 'brasil', label: 'Brasil', paises: ['Brasil', 'Brazil'] },
  { id: 'america', label: 'América do Sul', paises: ['Argentina', 'Chile', 'Colômbia', 'Colombia', 'Uruguai', 'Paraguai', 'Peru', 'Equador', 'Venezuela', 'Bolívia', 'Bolivia', 'América do Sul', 'America do Sul'] },
  { id: 'europa', label: 'Europa', paises: ['Inglaterra', 'Espanha', 'Itália', 'Alemanha', 'França', 'Portugal', 'Holanda', 'Bélgica', 'Turquia', 'Europa'] },
  { id: 'mundo', label: 'Mundo', paises: ['Mundo', 'World', 'Internacional', 'África', 'Africa', 'Ásia', 'Asia'] },
]

function continenteDa(country?: string): string {
  const c = (country || '').toLowerCase()
  for (const g of GRUPOS_CONTINENTE) {
    if (g.paises.some((p) => p.toLowerCase() === c)) return g.id
  }
  return 'outros'
}

export default function LigasPage() {
  const [leagues, setLeagues] = useState<League[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [busca, setBusca] = useState('')
  const [somenteFavs, setSomenteFavs] = useState(false)
  const { favoritos, isLigaFavorita, alternarLiga } = useFavoritos()

  useEffect(() => {
    const fetch = USE_MOCK ? Promise.resolve({ leagues: mockLeagues }) : getLeagues()
    fetch
      .then((d) => setLeagues(d.leagues || []))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [])

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return leagues.filter((l) => {
      if (somenteFavs && !isLigaFavorita(l.id)) return false
      if (!q) return true
      return (l.name + ' ' + (l.name_pt || '') + ' ' + (l.country || '')).toLowerCase().includes(q)
    })
  }, [leagues, busca, somenteFavs, isLigaFavorita])

  const grupos = useMemo(() => {
    const acc: Record<string, League[]> = {}
    for (const l of filtradas) {
      const key = continenteDa(l.country)
      ;(acc[key] ||= []).push(l)
    }
    return GRUPOS_CONTINENTE.map((g) => ({ ...g, ligas: acc[g.id] || [] })).filter((g) => g.ligas.length > 0)
      .concat(acc['outros'] ? [{ id: 'outros', label: 'Outros', paises: [], ligas: acc['outros'] }] : [])
  }, [filtradas])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      <main className="container mx-auto max-w-6xl px-4 py-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">Ligas</h1>
          <div className="flex items-center gap-2">
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar liga ou país..."
              className="w-56 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-white/10 dark:bg-midnight-850 dark:text-white"
              aria-label="Buscar ligas"
            />
            <Chip active={somenteFavs} onClick={() => setSomenteFavs(!somenteFavs)}>
              ★ Favoritas
            </Chip>
          </div>
        </div>

        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
          </div>
        ) : error ? (
          <ErrorState message="Não foi possível carregar as ligas." onRetry={() => window.location.reload()} />
        ) : grupos.length === 0 ? (
          <EmptyState title="Nenhuma liga encontrada" description="Tente outro termo de busca ou remova o filtro de favoritas." />
        ) : (
          <div className="space-y-6">
            {grupos.map((g) => (
              <section key={g.id}>
                <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  {g.label}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {g.ligas.map((l) => {
                    const fav = isLigaFavorita(l.id)
                    return (
                      <Link
                        key={l.id}
                        href={`/liga/${l.id}`}
                        className="group flex items-center gap-3 rounded-lg border bg-white p-4 shadow-sm transition-all hover:shadow-md dark:border-white/10 dark:bg-midnight-850"
                      >
                        {l.logo_url ? (
                          <img src={l.logo_url} alt="" className="h-10 w-10 rounded object-contain" loading="lazy" />
                        ) : (
                          <Escudo nome={l.name_pt || l.name} tamanho={40} className="h-10 w-10" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                            {l.name_pt || l.name}
                          </p>
                          <p className="truncate text-xs text-gray-500 dark:text-slate-400">
                            {l.country || 'Internacional'}{l.season ? ` · ${l.season}` : ''}
                          </p>
                        </div>
                        <button
                          onClick={(e) => { e.preventDefault(); alternarLiga(l.id) }}
                          aria-label={fav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                          className={cn(
                            'rounded-full p-1.5 transition-colors',
                            fav ? 'text-amber-500' : 'text-gray-300 hover:text-amber-400 dark:text-slate-400'
                          )}
                        >
                          <svg className="h-5 w-5" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                          </svg>
                        </button>
                      </Link>
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
