'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { getTeamDetails, Team, Match, Player, Standing, getLeagueStandings } from '@/lib/api'
import Escudo from '@/components/Escudo'
import MatchCard from '@/components/MatchCard'
import { Tabs } from '@/components/ui/Tabs'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { useFavoritos } from '@/lib/favorites'
import { useMeuTime } from '@/lib/meuTime'
import { useToast } from '@/components/ui/Toast'
import { categoriaStatus } from '@/lib/status'
import { cn } from '@/lib/utils'

type TabType = 'resumo' | 'jogos' | 'elenco' | 'estatisticas' | 'classificacao'

const GRUPOS_POSICAO: { chave: string; label: string; posicoes: string[] }[] = [
  { chave: 'goleiros', label: 'Goleiros', posicoes: ['G', 'GK', 'Goalkeeper'] },
  { chave: 'defensores', label: 'Defensores', posicoes: ['D', 'DF', 'Defender'] },
  { chave: 'meias', label: 'Meias', posicoes: ['M', 'MF', 'Midfielder'] },
  { chave: 'atacantes', label: 'Atacantes', posicoes: ['A', 'FW', 'Attacker', 'Forward'] },
]

function agruparPorPosicao(players: Player[]) {
  const grupos: Record<string, Player[]> = {}
  const resto: Player[] = []
  for (const p of players) {
    const pos = (p.position || '').toUpperCase()
    const grupo = GRUPOS_POSICAO.find((g) => g.posicoes.some((x) => pos.includes(x)))
    if (grupo) (grupos[grupo.chave] ||= []).push(p)
    else resto.push(p)
  }
  return { grupos, resto }
}

export default function TimePage() {
  const params = useParams()
  const teamId = parseInt(params.id as string)

  const [team, setTeam] = useState<Team | null>(null)
  const [matches, setMatches] = useState<Match[]>([])
  const [players, setPlayers] = useState<Player[]>([])
  const [standings, setStandings] = useState<Standing[]>([])
  const [activeTab, setActiveTab] = useState<TabType>('resumo')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const { isTimeFavorito, alternarTime } = useFavoritos()
  const { meuTime, definirPrincipal } = useMeuTime()
  const toast = useToast()

  useEffect(() => {
    if (isNaN(teamId)) return
    let mounted = true
    setLoading(true)
    setError(false)

    const run = async () => {
      const data = await getTeamDetails(teamId)
      // Classificação: busca a liga do time via primeira partida e usa a tabela dela
      let st: Standing[] = []
      try {
        const primeiraLiga = data.matches?.[0]?.league_id
        if (primeiraLiga) {
          const sd = await getLeagueStandings(primeiraLiga)
          st = (sd.standings || []).filter((s) => s.team_id === teamId)
        }
      } catch { /* sem classificação */ }
      return { team: data.team, matches: data.matches, players: data.players, standings: st }
    }

    run()
      .then((d) => {
        if (!mounted) return
        setTeam(d.team)
        setMatches(d.matches || [])
        setPlayers(d.players || [])
        setStandings(d.standings || [])
      })
      .catch(() => mounted && setError(true))
      .finally(() => mounted && setLoading(false))
    return () => { mounted = false }
  }, [teamId])

  const { grupos: posGroups, resto } = useMemo(() => agruparPorPosicao(players), [players])

  const proximoJogo = useMemo(() => {
    const agora = Date.now()
    return matches
      .filter((m) => categoriaStatus(m.status) === 'agendado' && new Date(m.scheduled_date).getTime() > agora)
      .sort((a, b) => new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime())[0]
  }, [matches])

  const ultimosResultados = useMemo(() => {
    return matches
      .filter((m) => categoriaStatus(m.status) === 'finalizado')
      .sort((a, b) => new Date(b.scheduled_date).getTime() - new Date(a.scheduled_date).getTime())
      .slice(0, 5)
  }, [matches])

  if (loading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-6">
        <div className="mb-6 flex items-center gap-4">
          <Skeleton className="h-20 w-20 rounded-full" />
          <div className="space-y-2"><Skeleton className="h-6 w-40" /><Skeleton className="h-3 w-56" /></div>
        </div>
        <Skeleton className="mb-4 h-10 w-full" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      </div>
    )
  }

  if (error || !team) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-16">
        <ErrorState message="Time não encontrado ou dados indisponíveis." onRetry={() => window.location.reload()} />
      </div>
    )
  }

  const nome = team.name_pt || team.name
  const fav = isTimeFavorito(teamId)

  return (
    <div className="min-h-screen bg-paper dark:bg-midnight-950">
      {/* Cabeçalho do time */}
      <div className="border-b bg-white dark:border-white/10 dark:bg-midnight-850">
        <div className="container mx-auto flex max-w-4xl items-center gap-4 px-4 py-5">
          <Escudo nome={nome} sigla={team.code} logo={team.logo_url} tamanho={80} className="h-20 w-20" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold text-ink dark:text-white">{nome}</h1>
            <p className="text-sm text-muted dark:text-slate-400">
              {[team.country, team.venue_name && `Estádio: ${team.venue_name}`, team.founded && `Fundado em ${team.founded}`]
                .filter(Boolean).join(' · ')}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-center gap-1">
            {meuTime.principalId === teamId ? (
              <span className="rounded-full bg-brand/10 px-3 py-1.5 text-xs font-bold text-brand-deep dark:bg-primary-400/10 dark:text-primary-300">
                Meu time
              </span>
            ) : (
              <button
                onClick={() => { definirPrincipal(teamId); toast(`${team.name_pt || team.name} é seu time agora`, 'ok') }}
                className="min-h-[44px] rounded-xl border border-line bg-white px-3 text-xs font-bold text-brand-deep transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-midnight-850 dark:text-primary-300 dark:hover:bg-white/5"
              >
                Definir como meu time
              </button>
            )}
            <button
              onClick={() => alternarTime(teamId)}
              aria-label={fav ? 'Remover dos favoritos' : 'Favoritar time'}
              className={cn('rounded-full p-2', fav ? 'text-amber-500' : 'text-slate-400 hover:text-amber-400 dark:text-slate-400')}
            >
            <svg className="h-7 w-7" fill={fav ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
            </button>
          </div>
        </div>
      </div>

      <main className="container mx-auto max-w-4xl px-4 py-4">
        <Tabs
          tabs={[
            { id: 'resumo', label: 'Resumo' },
            { id: 'jogos', label: 'Jogos', badge: matches.length || undefined },
            { id: 'elenco', label: 'Elenco', badge: players.length || undefined },
            { id: 'estatisticas', label: 'Estatísticas' },
            { id: 'classificacao', label: 'Classificação' },
          ]}
          active={activeTab}
          onChange={(id) => setActiveTab(id as TabType)}
          ariaLabel="Seções do time"
        />

        {activeTab === 'resumo' && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {/* Próximo jogo */}
            <div className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
              <h3 className="mb-3 text-sm font-semibold">Próximo jogo</h3>
              {proximoJogo ? (
                <div className="space-y-2">
                  <p className="text-sm text-muted dark:text-slate-400">
                    {new Date(proximoJogo.scheduled_date).toLocaleString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    {proximoJogo.league_name && ` · ${proximoJogo.league_name}`}
                  </p>
                  <Link href={`/jogo/${proximoJogo.id}`}>
                    <MatchCard match={proximoJogo} showLeague={false} />
                  </Link>
                </div>
              ) : (
                <p className="text-sm text-muted">Nenhum jogo agendado.</p>
              )}
            </div>

            {/* Últimos resultados */}
            <div className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
              <h3 className="mb-3 text-sm font-semibold">Últimos resultados</h3>
              {ultimosResultados.length === 0 ? (
                <p className="text-sm text-muted">Sem jogos finalizados.</p>
              ) : (
                <div className="flex gap-2">
                  {ultimosResultados.map((m) => {
                    const ehCasa = m.home_team_id === teamId
                    const placarCasa = ehCasa ? m.home_score : m.away_score
                    const placarFora = ehCasa ? m.away_score : m.home_score
                    const resultado = placarCasa > placarFora ? 'V' : placarCasa < placarFora ? 'D' : 'E'
                    const adversario = ehCasa ? m.away_team_name : m.home_team_name
                    return (
                      <Link
                        key={m.id}
                        href={`/jogo/${m.id}`}
                        title={`${adversario}: ${placarCasa} x ${placarFora}`}
                        className={cn(
                          'flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-white',
                          resultado === 'V' ? 'bg-green-600' : resultado === 'D' ? 'bg-red-600' : 'bg-yellow-500'
                        )}
                      >
                        {resultado}
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Posição na classificação */}
            {standings.length > 0 && (
              <div className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850 sm:col-span-2">
                <h3 className="mb-2 text-sm font-semibold">Classificação</h3>
                {standings.map((s) => (
                  <p key={s.id} className="text-sm text-muted dark:text-slate-400">
                    Campeonato: <strong className="text-ink dark:text-white">{s.position}º</strong> · {s.points} pts · {s.won}V {s.draw}E {s.lost}D
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'jogos' && (
          <div className="mt-4 space-y-3">
            {matches.length === 0 ? (
              <EmptyState title="Sem jogos" description="Nenhuma partida encontrada para este time." />
            ) : (
              matches.map((m) => <MatchCard key={m.id} match={m} />)
            )}
          </div>
        )}

        {activeTab === 'elenco' && (
          <div className="mt-4 space-y-5">
            {players.length === 0 ? (
              <EmptyState title="Elenco indisponível" description="O elenco deste time ainda não foi carregado." />
            ) : (
              <>
                {GRUPOS_POSICAO.map((g) => {
                  const lista = posGroups[g.chave]
                  if (!lista?.length) return null
                  return (
                    <div key={g.chave}>
                      <h3 className="mb-2 text-sm font-semibold text-muted dark:text-slate-400">{g.label}</h3>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {lista.map((p) => (
                          <div key={p.id} className="flex items-center gap-3 rounded-lg border bg-white p-3 dark:border-white/10 dark:bg-midnight-850">
                            {p.photo_url ? (
                              <img src={p.photo_url} alt="" className="h-9 w-9 rounded-full object-cover" loading="lazy" />
                            ) : (
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-200 text-xs font-bold dark:bg-midnight-800">
                                {(p.name || '?').slice(0, 1)}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">{p.name}</p>
                              <p className="text-xs text-muted">
                                {p.shirt_number ? `#${p.shirt_number} · ` : ''}{p.position || 'N/D'}{p.nationality ? ` · ${p.nationality}` : ''}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                })}
                {resto.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-sm font-semibold text-muted dark:text-slate-400">Outros</h3>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {resto.map((p) => (
                        <div key={p.id} className="flex items-center gap-3 rounded-lg border bg-white p-3 dark:border-white/10 dark:bg-midnight-850">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-200 text-xs font-bold dark:bg-midnight-800">
                            {(p.name || '?').slice(0, 1)}
                          </div>
                          <p className="truncate text-sm font-medium">{p.name}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === 'estatisticas' && (
          <div className="mt-4 rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
            <h3 className="mb-3 text-sm font-semibold">Estatísticas da temporada</h3>
            <p className="text-sm text-muted dark:text-slate-400">
              Estatísticas agregadas da temporada não estão disponíveis no momento. Use a aba Jogos para ver partidas e a aba Classificação para a posição do time.
            </p>
          </div>
        )}

        {activeTab === 'classificacao' && (
          <div className="mt-4">
            {standings.length === 0 ? (
              <EmptyState title="Sem classificação" description="Este time não aparece nas tabelas carregadas." />
            ) : (
              standings.map((s) => (
                <div key={s.id} className="mb-3 rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
                  <p className="mb-1 font-semibold">{s.position}º lugar</p>
                  <p className="text-sm text-muted dark:text-slate-400">
                    {s.played} jogos · {s.points} pontos · {s.goals_for} GP · {s.goals_against} GC
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </main>
    </div>
  )
}
