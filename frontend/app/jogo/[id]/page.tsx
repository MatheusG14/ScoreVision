'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { getMatchDetails, getMatchesByTeam, getLeagueStandings, Match, MatchEvent, MatchStatistics, Lineup, LineupPlayer } from '@/lib/api'
import { initializeSocket, joinMatch, leaveMatch, onMatchEvent, offMatchEvent, onStatsUpdate, offStatsUpdate } from '@/lib/socket'
import { getStatusLabel, getStatusColor, formatMinute } from '@/lib/utils'
import { categoriaStatus } from '@/lib/status'
import { soundManager } from '@/lib/sound'
import Escudo from '@/components/Escudo'
import MatchCard from '@/components/MatchCard'
import { Tabs } from '@/components/ui/Tabs'
import { Badge } from '@/components/ui/Badge'
import { StatBar } from '@/components/ui/StatBar'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { CardAnalise } from '@/components/ia/CardAnalise'
import { analisarJogoIA, type AnaliseJogo } from '@/lib/ia'
import { USE_MOCK, mockDetalheJogo } from '@/lib/mock/data'
import { cn } from '@/lib/utils'

type TabType = 'resumo' | 'estatisticas' | 'escalacoes' | 'eventos' | 'confronto' | 'analise'

const TABS = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'estatisticas', label: 'Estatísticas' },
  { id: 'escalacoes', label: 'Escalações' },
  { id: 'eventos', label: 'Lance a Lance' },
  { id: 'confronto', label: 'Confronto' },
  { id: 'analise', label: 'Análise' },
]

function calculatePercentage(val1: number = 0, val2: number = 0): number {
  const sum = (val1 || 0) + (val2 || 0)
  if (sum <= 0) return 50
  return Math.round(((val1 || 0) / sum) * 100)
}

/** Status interno → tipo do Badge */
function badgeStatus(status: string) {
  const cat = categoriaStatus(status)
  if (cat === 'ao_vivo') return status === 'HT' ? 'INTERVALO' : 'AO_VIVO'
  if (cat === 'finalizado') return 'FINALIZADO'
  if (cat === 'agendado') return 'AGENDADO'
  if (status === 'AWD') return 'ADIADO'
  if (status === 'CANCELLED') return 'CANCELADO'
  return 'OUTRO'
}

export default function JogoPage() {
  const params = useParams()
  const matchId = parseInt(params.id as string)

  const [match, setMatch] = useState<Match | null>(null)
  const [events, setEvents] = useState<MatchEvent[]>([])
  const [statistics, setStatistics] = useState<MatchStatistics[]>([])
  const [lineups, setLineups] = useState<Lineup[]>([])
  const [activeTab, setActiveTab] = useState<TabType>('resumo')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Confronto direto (H2H)
  const [h2h, setH2h] = useState<Match[]>([])
  const [loadingH2h, setLoadingH2h] = useState(false)
  const [iaAberta, setIaAberta] = useState(false)
  const [analise, setAnalise] = useState<AnaliseJogo | null>(null)
  const [loadingIA, setLoadingIA] = useState(false)
  const [erroIA, setErroIA] = useState<string | null>(null)

  const abrirAnaliseIA = useCallback(async () => {
    setIaAberta(true)
    if (analise || loadingIA) return
    setLoadingIA(true)
    setErroIA(null)
    const r = await analisarJogoIA(Number(matchId))
    if (r.dados) setAnalise(r.dados)
    else setErroIA(r.erro || 'Não foi possível gerar a análise.')
    setLoadingIA(false)
  }, [analise, loadingIA, matchId])

  const handleMatchEvent = useCallback((payload: any) => {
    const rawData = payload?.data || payload
    const eventMatchId = rawData?.match_id || payload?.match_id
    if (eventMatchId && eventMatchId !== matchId) return

    const event = rawData?.event || rawData
    if (event && event.type) {
      setEvents((prev) => {
        const exists = prev.some(
          (e) => (event.id && e.id === event.id) || (event.api_id && e.api_id === event.api_id)
        )
        if (exists) return prev
        return [...prev, event]
      })

      if (event.type.toLowerCase() === 'goal') {
        setMatch((prevMatch) => {
          if (!prevMatch) return prevMatch
          return {
            ...prevMatch,
            home_score: event.is_home ? prevMatch.home_score + 1 : prevMatch.home_score,
            away_score: !event.is_home ? prevMatch.away_score + 1 : prevMatch.away_score,
          }
        })
        soundManager.enqueue('goal', event.id || event.api_id)
      } else if (event.type.toLowerCase() === 'card') {
        const isRed = event.detail?.toLowerCase().includes('red')
        soundManager.enqueue(isRed ? 'red_card' : 'yellow_card', event.id || event.api_id)
      } else if (event.type.toLowerCase() === 'substitution' || event.type.toLowerCase() === 'subst') {
        soundManager.enqueue('substitution', event.id || event.api_id)
      }
    }
  }, [matchId])

  const handleStatsUpdate = useCallback((payload: any) => {
    const rawData = payload?.data || payload
    const eventMatchId = rawData?.match_id || payload?.match_id
    if (eventMatchId && eventMatchId !== matchId) return

    const teamId = rawData?.team_id
    const stats = rawData?.stats
    if (teamId && stats) {
      setStatistics((prev) => {
        const existingIndex = prev.findIndex((s) => s.team_id === teamId)
        if (existingIndex >= 0) {
          const updated = [...prev]
          updated[existingIndex] = { ...updated[existingIndex], ...stats }
          return updated
        }
        return [...prev, { team_id: teamId, ...stats }]
      })
    }
  }, [matchId])

  useEffect(() => {
    let isMounted = true

    const fetchDetails = async () => {
      setLoading(true)
      setError(null)
      try {
        if (USE_MOCK) {
          const d = mockDetalheJogo(matchId)
          if (isMounted) {
            setMatch(d.match)
            setEvents(d.eventos as any)
            setStatistics(d.statistics as any)
            setLineups(d.lineups as any)
          }
          return
        }
        const data = await getMatchDetails(matchId)
        if (isMounted) {
          setMatch(data.match)
          setEvents(data.events || [])
          setStatistics(data.statistics || [])
          setLineups(data.lineups || [])
        }
      } catch {
        if (isMounted) setError('Não foi possível carregar os detalhes da partida.')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    fetchDetails()

    if (!USE_MOCK) {
      initializeSocket()
      joinMatch(matchId)
      onMatchEvent(handleMatchEvent)
      onStatsUpdate(handleStatsUpdate)
    }

    return () => {
      isMounted = false
      if (!USE_MOCK) {
        offMatchEvent(handleMatchEvent)
        offStatsUpdate(handleStatsUpdate)
        leaveMatch(matchId)
      }
    }
  }, [matchId, handleMatchEvent, handleStatsUpdate])

  // Carrega confronto direto quando a aba é aberta
  useEffect(() => {
    if (activeTab !== 'confronto' || !match || h2h.length > 0 || USE_MOCK) return
    setLoadingH2h(true)
    Promise.all([
      getMatchesByTeam(match.home_team_id).catch(() => ({ matches: [] })),
      getMatchesByTeam(match.away_team_id).catch(() => ({ matches: [] })),
    ])
      .then(([homeData, awayData]) => {
        // Jogos entre os dois times: mandante de um = visitante do outro
        const comuns = homeData.matches.filter((m) =>
          (m.home_team_id === match.away_team_id && m.away_team_id === match.home_team_id) ||
          (m.home_team_id === match.home_team_id && m.away_team_id === match.away_team_id)
        )
        // Remove duplicatas
        const vistos = new Set<number>()
        const unicos = [...comuns, ...awayData.matches.filter((m) =>
          (m.home_team_id === match.away_team_id && m.away_team_id === match.home_team_id) ||
          (m.home_team_id === match.home_team_id && m.away_team_id === match.away_team_id)
        )].filter((m) => {
          if (vistos.has(m.id)) return false
          vistos.add(m.id)
          return true
        })
        setH2h(unicos.slice(0, 5))
      })
      .finally(() => setLoadingH2h(false))
  }, [activeTab, match, h2h.length])

  if (loading) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-6">
        <div className="mb-6 rounded-lg border bg-white p-6 dark:border-white/10 dark:bg-midnight-850">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <Skeleton className="h-4 w-28" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-8" />
              <Skeleton className="h-8 w-8" />
            </div>
            <div className="flex items-center gap-3">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-10 rounded-full" />
            </div>
          </div>
        </div>
        <Skeleton className="h-10 w-full" />
        <div className="mt-6 space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      </div>
    )
  }

  if (error || !match) {
    return (
      <div className="container mx-auto max-w-4xl px-4 py-16">
        <ErrorState
          message={error || 'Partida não encontrada.'}
          onRetry={() => window.location.reload()}
        />
      </div>
    )
  }

  const homeStats = statistics.find((s) => s.team_id === match.home_team_id)
  const awayStats = statistics.find((s) => s.team_id === match.away_team_id)
  const aoVivo = categoriaStatus(match.status) === 'ao_vivo' || match.status === 'HT'

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      {/* Cabeçalho da partida */}
      <div className="sticky top-16 z-40 border-b bg-white/95 backdrop-blur dark:bg-midnight-850/95">
        <div className="container mx-auto max-w-4xl px-4 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
              <span className="truncate text-sm font-medium">{match.home_team_name}</span>
              <Escudo nome={match.home_team_name} logo={match.home_team_logo} tamanho={36} className="h-9 w-9" />
            </div>
            <div className="flex flex-col items-center" aria-live="polite">
              <div className="flex items-center gap-2 text-2xl font-bold tabular-nums">
                <span>{match.home_score}</span>
                <span className="text-gray-400">-</span>
                <span>{match.away_score}</span>
              </div>
              <Badge status={badgeStatus(match.status)} minuto={match.minute ?? match.elapsed_time} />
            </div>
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
              <Escudo nome={match.away_team_name} logo={match.away_team_logo} tamanho={36} className="h-9 w-9" />
              <span className="truncate text-sm font-medium">{match.away_team_name}</span>
            </div>
          </div>
          <div className="mt-1 text-center text-xs text-gray-500 dark:text-slate-400">
            {match.league_name && <span>{match.league_name}</span>}
            {match.round && <span> · {match.round}</span>}
            {match.stadium && <span> · {match.stadium}</span>}
          </div>
          <button
            onClick={abrirAnaliseIA}
            className="mx-auto mt-2 flex items-center gap-1.5 rounded-full bg-gradient-to-r from-primary-500 to-primary-700 px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-transform active:scale-95"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5"><path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
            Analisar com IA
          </button>
        </div>
      </div>

      <main className="container mx-auto max-w-4xl px-4 py-4">
        <Tabs tabs={TABS} active={activeTab} onChange={(id) => setActiveTab(id as TabType)} ariaLabel="Seções da partida" />

        {/* RESUMO */}
        {activeTab === 'resumo' && (
          <div className="mt-4 space-y-4">
            {/* Informações */}
            <div className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
              <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <div><span className="text-gray-500">Estádio:</span> <span className="font-medium">{match.stadium || '-'}</span></div>
                <div><span className="text-gray-500">Árbitro:</span> <span className="font-medium">{match.referee || '-'}</span></div>
                <div><span className="text-gray-500">Público:</span> <span className="font-medium">{match.attendance ? match.attendance.toLocaleString('pt-BR') : '-'}</span></div>
                <div><span className="text-gray-500">Rodada:</span> <span className="font-medium">{match.round || '-'}</span></div>
              </div>
            </div>

            {/* Últimos lances */}
            <div className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
              <h3 className="mb-3 text-sm font-semibold">Últimos lances</h3>
              {events.length === 0 ? (
                <p className="text-sm text-gray-500">Nenhum evento registrado ainda.</p>
              ) : (
                <div className="space-y-3">
                  {events.slice(-5).reverse().map((event, idx) => (
                    <div key={event.id || idx} className="flex items-center gap-3 text-sm">
                      <span className="w-10 font-mono text-xs font-semibold text-gray-500">
                        {event.elapsed ? `${event.elapsed}'` : '-'}
                      </span>
                      <Escudo nome={event.team_name} logo={event.team_logo} tamanho={24} className="h-6 w-6" />
                      <span className="flex-1">
                        <span className="font-medium">{event.player_name || 'Jogador'}</span>
                        <span className="text-gray-500"> — {event.detail || event.type}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ESTATÍSTICAS */}
        {activeTab === 'estatisticas' && (
          <div className="mt-4 rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
            <h3 className="mb-4 text-sm font-semibold">Estatísticas do jogo</h3>
            {statistics.length === 0 ? (
              <EmptyState title="Sem estatísticas" description="Estatísticas ainda não disponíveis para esta partida." />
            ) : (
              <div className="space-y-4">
                {[
                  { label: 'Posse de bola', h: homeStats?.possession, a: awayStats?.possession, campo: 'possession' },
                  { label: 'Finalizações', h: homeStats?.shots_total, a: awayStats?.shots_total },
                  { label: 'Chutes no gol', h: homeStats?.shots_on_goal, a: awayStats?.shots_on_goal },
                  { label: 'Escanteios', h: homeStats?.corners, a: awayStats?.corners },
                  { label: 'Faltas', h: homeStats?.fouls, a: awayStats?.fouls },
                  { label: 'Cartões amarelos', h: homeStats?.yellow_cards, a: awayStats?.yellow_cards },
                  { label: 'Passes', h: homeStats?.passes_total, a: awayStats?.passes_total },
                  { label: 'Defesas', h: homeStats?.saves, a: awayStats?.saves },
                ].map((s) => (
                  <StatBar
                    key={s.label}
                    label={s.label}
                    casa={Number(s.h ?? 0)}
                    fora={Number(s.a ?? 0)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ESCALAÇÕES */}
        {activeTab === 'escalacoes' && (
          <div className="mt-4 rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
            <h3 className="mb-4 text-sm font-semibold">Escalações</h3>
            {lineups.length === 0 ? (
              <EmptyState title="Escalações não disponíveis" description="As escalações ainda não foram divulgadas." />
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {lineups.map((lineup) => (
                  <div key={lineup.id} className="space-y-3">
                    <div className="flex items-center justify-between border-b pb-2 dark:border-white/10">
                      <span className="flex items-center gap-2 font-semibold">
                        <Escudo nome={lineup.team_name} tamanho={24} className="h-6 w-6" />
                        {lineup.team_name}
                      </span>
                      <span className="text-xs text-gray-500">{lineup.formation || 'Formação N/D'}</span>
                    </div>
                    {lineup.coach_name && <p className="text-xs text-gray-500">Técnico: {lineup.coach_name}</p>}
                    <div className="space-y-1.5">
                      {lineup.players?.filter((p: LineupPlayer) => p.is_starting).map((player: LineupPlayer) => (
                        <div key={player.id} className="flex items-center gap-2 text-sm">
                          <span className="w-6 font-mono text-xs text-gray-400">{player.shirt_number || '-'}</span>
                          <span className="font-medium">{player.player_name}</span>
                          {player.captain && <span className="text-xs font-bold text-amber-500">(C)</span>}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* EVENTOS */}
        {activeTab === 'eventos' && (
          <div className="mt-4 rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
            <h3 className="mb-4 text-sm font-semibold">Lance a lance</h3>
            {events.length === 0 ? (
              <EmptyState title="Sem eventos" description="Nenhum evento registrado até o momento." />
            ) : (
              <div className="space-y-3">
                {[...events].reverse().map((event, idx) => (
                  <div key={event.id || idx} className="flex items-center gap-3 border-b border-gray-100 pb-3 text-sm last:border-0 dark:border-white/10">
                    <span className="w-10 font-mono text-xs font-bold text-primary-600">
                      {event.elapsed ? `${event.elapsed}'` : '-'}
                    </span>
                    <Escudo nome={event.team_name} logo={event.team_logo} tamanho={28} className="h-7 w-7" />
                    <div className="flex-1">
                      <span className="font-semibold">{event.player_name || 'Jogador'}</span>
                      <span className="text-gray-500"> — {event.detail || event.type}</span>
                      {event.assist_player_name && (
                        <span className="block text-xs text-gray-400">Assistência: {event.assist_player_name}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONFRONTO DIRETO */}
        {activeTab === 'confronto' && (
          <div className="mt-4 space-y-4">
            <div className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
              <h3 className="mb-3 text-sm font-semibold">Confrontos recentes</h3>
              {loadingH2h ? (
                <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
              ) : h2h.length === 0 ? (
                <EmptyState title="Sem confrontos" description="Não encontramos jogos recentes entre esses times." />
              ) : (
                <div className="space-y-2">
                  {h2h.map((m) => (
                    <MatchCard key={m.id} match={m} showLeague={false} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ANÁLISE */}
        {activeTab === 'analise' && (
          <div className="mt-4 space-y-4 rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
            <h3 className="text-sm font-semibold">Análise em tempo real</h3>
            <div className="space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-bold">{Number(match.xg_home || 0).toFixed(2)}</span>
                  <span className="text-gray-500">Gols esperados (xG)</span>
                  <span className="font-bold">{Number(match.xg_away || 0).toFixed(2)}</span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-midnight-800">
                  <div className="bg-blue-600" style={{ width: `${calculatePercentage(Number(match.xg_home), Number(match.xg_away))}%` }} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-lg bg-gray-100 p-3 dark:bg-midnight-800">
                  <span className="block text-xs text-gray-500">{match.home_team_name}</span>
                  <span className="text-base font-bold text-primary-600">{Math.round(Number(match.win_probability_home || 0.4) * 100)}%</span>
                </div>
                <div className="rounded-lg bg-gray-100 p-3 dark:bg-midnight-800">
                  <span className="block text-xs text-gray-500">Empate</span>
                  <span className="text-base font-bold">{Math.round(Number(match.win_probability_draw || 0.3) * 100)}%</span>
                </div>
                <div className="rounded-lg bg-gray-100 p-3 dark:bg-midnight-800">
                  <span className="block text-xs text-gray-500">{match.away_team_name}</span>
                  <span className="text-base font-bold text-primary-600">{Math.round(Number(match.win_probability_away || 0.3) * 100)}%</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Painel de análise por IA */}
      <BottomSheet aberto={iaAberta} onFechar={() => setIaAberta(false)} titulo="Análise por IA">
        {loadingIA && (
          <div className="space-y-3" aria-label="Gerando análise">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        )}
        {erroIA && !loadingIA && (
          <div className="py-6 text-center">
            <p className="text-sm text-red-600 dark:text-red-400">{erroIA}</p>
            <button
              onClick={() => { setAnalise(null); setErroIA(null); abrirAnaliseIA() }}
              className="mt-3 rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Tentar novamente
            </button>
          </div>
        )}
        {analise && !loadingIA && (
          <div className="space-y-3">
            <CardAnalise analise={analise} nomeCasa={match.home_team_name} nomeFora={match.away_team_name} />
            <button
              onClick={async () => { setAnalise(null); setLoadingIA(true); const r = await analisarJogoIA(Number(matchId)); if (r.dados) setAnalise(r.dados); setLoadingIA(false) }}
              className="w-full rounded-xl border border-gray-300 py-2.5 text-sm font-semibold dark:border-white/10"
            >
              Gerar nova análise
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  )
}
