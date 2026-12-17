'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import {
  getLeagueById,
  getLeagueStandings,
  getLeagueTopScorers,
  getMatchesByLeague,
  League,
  Match,
  Team,
  TopScorer,
} from '@/lib/api'
import MatchCard from '@/components/MatchCard'
import Escudo from '@/components/Escudo'
import { Tabs } from '@/components/ui/Tabs'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { SecaoClassificacao } from '@/components/SecaoClassificacao'
import { useFavoritos } from '@/lib/favorites'

type TabType = 'jogos' | 'classificacao' | 'artilheiros' | 'times'

export default function LigaPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const ligaId = parseInt(params.id as string)
  const temporadaParam = searchParams.get('temporada')

  const [league, setLeague] = useState<League | null>(null)
  const [matches, setMatches] = useState<Match[]>([])
  const [scorers, setScorers] = useState<TopScorer[]>([])
  const [teams, setTeams] = useState<Team[]>([])
  const [activeTab, setActiveTab] = useState<TabType>('jogos')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const { isLigaFavorita, alternarLiga } = useFavoritos()

  useEffect(() => {
    if (isNaN(ligaId)) return
    let mounted = true
    setLoading(true)
    setError(false)

    const base = getLeagueById(ligaId)

    Promise.all([
      base,
      getMatchesByLeague(ligaId).catch(() => ({ matches: [] })),
      getLeagueStandings(ligaId).catch(() => ({ standings: [] })),
      getLeagueTopScorers(ligaId).catch(() => ({ topScorers: [] })),
    ])
      .then(([ligaData, matchesData, standingsData, scorersData]) => {
        if (!mounted) return
        const ms = matchesData.matches || []
        const st = standingsData.standings || []
        setLeague(ligaData.league)
        setMatches(ms)
        setScorers(scorersData.topScorers || [])
        // Times da liga: da classificação; se vazia (ex.: copa), dos jogos
        const timesMap = new Map<number, Team>()
        for (const s of st) {
          if (s.team_id && !timesMap.has(s.team_id)) {
            timesMap.set(s.team_id, {
              id: s.team_id, api_id: s.team_id, name: s.team_name || `Time ${s.team_id}`,
              code: s.team_code, logo_url: s.team_logo, country: ligaData.league?.country,
              created_at: '', updated_at: '',
            })
          }
        }
        for (const m of ms) {
          for (const [tid, nome, logo] of [
            [m.home_team_id, m.home_team_name, m.home_team_logo],
            [m.away_team_id, m.away_team_name, m.away_team_logo],
          ] as const) {
            if (tid && nome && !timesMap.has(tid)) {
              timesMap.set(tid, {
                id: tid, api_id: tid, name: nome, logo_url: logo,
                country: ligaData.league?.country, created_at: '', updated_at: '',
              })
            }
          }
        }
        setTeams([...timesMap.values()])
      })
      .catch(() => mounted && setError(true))
      .finally(() => mounted && setLoading(false))

    return () => { mounted = false }
  }, [ligaId])

  const jogosPorRodada = useMemo(() => {
    const acc: Record<string, Match[]> = {}
    for (const m of matches) {
      const rodada = m.round || 'Jogos'
      ;(acc[rodada] ||= []).push(m)
    }
    return Object.entries(acc)
  }, [matches])

  if (loading) {
    return (
      <div className="container mx-auto max-w-5xl px-4 py-6">
        <div className="mb-6 flex items-center gap-4">
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="space-y-2"><Skeleton className="h-5 w-48" /><Skeleton className="h-3 w-32" /></div>
        </div>
        <Skeleton className="mb-4 h-10 w-full" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36" />)}
        </div>
      </div>
    )
  }

  if (error || !league) {
    return (
      <div className="container mx-auto max-w-5xl px-4 py-16">
        <ErrorState message="Liga não encontrada ou dados indisponíveis." onRetry={() => window.location.reload()} />
      </div>
    )
  }

  const fav = isLigaFavorita(ligaId)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      {/* Cabeçalho da liga */}
      <div className="border-b bg-white dark:border-white/10 dark:bg-midnight-850">
        <div className="container mx-auto flex max-w-5xl items-center gap-4 px-4 py-5">
          {league.logo_url ? (
            <img src={league.logo_url} alt="" className="h-14 w-14 rounded-lg object-contain" />
          ) : (
            <Escudo nome={league.name_pt || league.name} tamanho={56} className="h-14 w-14" />
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold text-gray-900 dark:text-white">
              {league.name_pt || league.name}
            </h1>
            <p className="text-sm text-gray-500 dark:text-slate-400">
              {league.country || 'Internacional'}{league.season ? ` · Temporada ${league.season}` : ''}
            </p>
          </div>
          <button
            onClick={() => alternarLiga(ligaId)}
            aria-label={fav ? 'Remover dos favoritos' : 'Favoritar liga'}
            className={fav ? 'text-amber-500' : 'text-gray-300 hover:text-amber-400 dark:text-slate-400'}
          >
            <svg className="h-7 w-7" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          </button>
        </div>
      </div>

      <main className="container mx-auto max-w-5xl px-4 py-4">
        <Tabs
          tabs={[
            { id: 'jogos', label: 'Jogos', badge: matches.length || undefined },
            { id: 'classificacao', label: 'Classificação' },
            { id: 'artilheiros', label: 'Artilheiros' },
            { id: 'times', label: 'Times', badge: teams.length || undefined },
          ]}
          active={activeTab}
          onChange={(id) => setActiveTab(id as TabType)}
          ariaLabel="Seções da liga"
        />

        {activeTab === 'jogos' && (
          <div className="mt-4 space-y-6">
            {jogosPorRodada.length === 0 ? (
              <EmptyState title="Sem jogos" description="Nenhuma partida registrada nesta liga." />
            ) : (
              jogosPorRodada.map(([rodada, jogos]) => (
                <section key={rodada}>
                  <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                    {rodada}
                  </h2>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {jogos.map((m) => <MatchCard key={m.id} match={m} showLeague={false} />)}
                  </div>
                </section>
              ))
            )}
          </div>
        )}

        {activeTab === 'classificacao' && (
          <div className="mt-4">
            <SecaoClassificacao league={league} />
          </div>
        )}

        {activeTab === 'artilheiros' && (
          <div className="mt-4 rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
            <h3 className="mb-4 text-sm font-semibold">Artilharia</h3>
            {scorers.length === 0 ? (
              <EmptyState title="Sem dados" description="A artilharia desta liga ainda não está disponível." />
            ) : (
              <div className="space-y-2">
                {scorers.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 text-sm">
                    <span className="w-6 text-center font-bold text-gray-400">{s.goals}</span>
                    <div>
                      <p className="font-medium">{s.player_name}</p>
                      <p className="text-xs text-gray-500">{s.team_name}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'times' && (
          <div className="mt-4">
            {teams.length === 0 ? (
              <EmptyState title="Times indisponíveis" description="Não foi possível carregar os participantes." />
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {teams.map((t) => (
                  <Link
                    key={t.id}
                    href={`/time/${t.id}`}
                    className="flex items-center gap-3 rounded-lg border bg-white p-3 transition-shadow hover:shadow-md dark:border-white/10 dark:bg-midnight-850"
                  >
                    <Escudo nome={t.name_pt || t.name} sigla={t.code} logo={t.logo_url} tamanho={32} className="h-8 w-8" />
                    <span className="truncate text-sm font-medium">{t.name_pt || t.name}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
