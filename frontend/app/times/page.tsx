'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { getTeams, getLeagues, Team, League } from '@/lib/api'
import Escudo from '@/components/Escudo'
import { Chip } from '@/components/ui/Chip'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useFavoritos } from '@/lib/favorites'
import { USE_MOCK, mockLeagues, mockTeams } from '@/lib/mock/data'
import { cn } from '@/lib/utils'

export default function TimesPage() {
  const [teams, setTeams] = useState<Team[]>([])
  const [leagues, setLeagues] = useState<League[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [busca, setBusca] = useState('')
  const [pais, setPais] = useState<string | null>(null)
  const [somenteFavs, setSomenteFavs] = useState(false)
  const { isTimeFavorito, alternarTime } = useFavoritos()

  useEffect(() => {
    let mounted = true
    const timesFetch = USE_MOCK
      ? Promise.resolve({ teams: Object.values(mockTeams) })
      : getTeams()
    const ligasFetch = USE_MOCK
      ? Promise.resolve({ leagues: mockLeagues })
      : getLeagues()

    Promise.all([timesFetch, ligasFetch])
      .then(([t, l]) => {
        if (!mounted) return
        setTeams(t.teams || [])
        setLeagues(l.leagues || [])
      })
      .catch(() => mounted && setError(true))
      .finally(() => mounted && setLoading(false))
    return () => { mounted = false }
  }, [])

  const paises = useMemo(() => {
    const set = new Set(teams.map((t) => t.country).filter(Boolean) as string[])
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'))
  }, [teams])

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    return teams.filter((t) => {
      if (somenteFavs && !isTimeFavorito(t.id)) return false
      if (pais && t.country !== pais) return false
      if (!q) return true
      return `${t.name} ${t.name_pt || ''} ${t.short_name || ''} ${t.code || ''}`.toLowerCase().includes(q)
    })
  }, [teams, busca, pais, somenteFavs, isTimeFavorito])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      <main className="container mx-auto max-w-5xl px-4 py-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Times {filtrados.length > 0 && <span className="text-sm font-normal text-slate-400 dark:text-slate-500">({filtrados.length})</span>}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Clubes disponíveis na plataforma</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar time..."
                className="w-52 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/30 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
                aria-label="Buscar times"
              />
            </div>
            <Chip active={somenteFavs} onClick={() => setSomenteFavs(!somenteFavs)}>★ Favoritos</Chip>
          </div>
        </div>

        {paises.length > 1 && (
          <div className="mb-4 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filtrar por país">
            <Chip active={pais === null} onClick={() => setPais(null)}>Todos</Chip>
            {paises.slice(0, 12).map((p) => (
              <Chip key={p} active={pais === p} onClick={() => setPais(pais === p ? null : p)}>{p}</Chip>
            ))}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="h-14" />)}
          </div>
        ) : error ? (
          <ErrorState message="Não foi possível carregar os times." onRetry={() => window.location.reload()} />
        ) : filtrados.length === 0 ? (
          <EmptyState title="Nenhum time encontrado" description="Ajuste a busca ou os filtros." />
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtrados.map((t) => {
              const fav = isTimeFavorito(t.id)
              return (
                <div
                  key={t.id}
                  className="group relative flex items-center gap-3 rounded-card border border-slate-200 bg-white p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-md dark:border-white/[0.07] dark:bg-midnight-850 dark:hover:border-primary-400/30 dark:hover:bg-midnight-800"
                >
                  <Link href={`/time/${t.id}`} className="flex min-w-0 flex-1 items-center gap-3" aria-label={`Ver ${t.name_pt || t.name}`}>
                    <Escudo nome={t.name_pt || t.name} sigla={t.code} logo={t.logo_url} tamanho={36} className="h-9 w-9 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{t.name_pt || t.name}</p>
                      <p className="truncate text-xs text-slate-500 dark:text-slate-400">{t.country || ''}</p>
                    </div>
                  </Link>
                  <button
                    onClick={() => alternarTime(t.id)}
                    aria-label={fav ? 'Remover dos favoritos' : 'Favoritar time'}
                    aria-pressed={fav}
                    className={cn('relative z-10 shrink-0 rounded-full p-1.5 transition-colors', fav ? 'text-amber-500' : 'text-slate-300 hover:bg-amber-50 hover:text-amber-400 dark:text-slate-600 dark:hover:bg-white/5')}
                  >
                    <svg className="h-5 w-5" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                    </svg>
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
