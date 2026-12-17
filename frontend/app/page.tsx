'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  getTeamDetails,
  getLeagueStandings,
  Match,
  Standing,
  Team,
} from '@/lib/api'
import { useMeuTime, jaEscolheuTime } from '@/lib/meuTime'
import { useFavoritos } from '@/lib/favorites'
import { categoriaStatus } from '@/lib/status'
import { formatarDataHoraSP, formatarDataCurtaSP, formatarContagem } from '@/lib/dates'
import { EscolherTime } from '@/components/EscolherTime'
import MatchCard from '@/components/MatchCard'
import Escudo from '@/components/Escudo'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { cn } from '@/lib/utils'

function porData(a: Match, b: Match) {
  return new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime()
}

export default function HomePage() {
  const { meuTime, montado, definirPrincipal } = useMeuTime()
  const { favoritos } = useFavoritos()
  const principalId = meuTime.principalId

  const [pickerAberto, setPickerAberto] = useState(false)
  const [team, setTeam] = useState<Team | null>(null)
  const [matches, setMatches] = useState<Match[]>([])
  const [standings, setStandings] = useState<Standing[]>([])
  const [secundarios, setSecundarios] = useState<{ id: number; nome: string; proximo?: Match }[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [agora, setAgora] = useState(() => new Date())

  // Primeiro acesso sem time escolhido → abre o seletor (pode pular)
  useEffect(() => {
    if (montado && principalId == null && !jaEscolheuTime()) setPickerAberto(true)
  }, [montado, principalId])

  // Countdown atualizado a cada 30s
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  const carregar = useCallback(async () => {
    if (principalId == null) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const detalhes = await getTeamDetails(principalId)
      if (!detalhes.team) throw new Error('time')
      setTeam(detalhes.team)
      setMatches(detalhes.matches || [])

      // Liga para a tabela: prioriza a competição do próximo/jogo ao vivo
      const comLiga = [...(detalhes.matches || [])].sort((a, b) => {
        const peso = (m: Match) => (categoriaStatus(m.status) === 'ao_vivo' ? 0 : categoriaStatus(m.status) === 'agendado' ? 1 : 2)
        return peso(a) - peso(b) || porData(a, b)
      })
      const ligaId = comLiga.find((m) => m.league_id)?.league_id
      if (ligaId) {
        getLeagueStandings(ligaId)
          .then((r) => setStandings(r.standings || []))
          .catch(() => setStandings([]))
      } else {
        setStandings([])
      }
    } catch {
      setError('Não foi possível carregar os dados do seu time.')
    } finally {
      setLoading(false)
    }
  }, [principalId])

  useEffect(() => { carregar() }, [carregar])

  // Times secundários (favoritos exceto o principal): só o próximo jogo de cada um
  useEffect(() => {
    const ids = favoritos.times.filter((id) => id !== principalId).slice(0, 3)
    if (ids.length === 0) { setSecundarios([]); return }
    let vivo = true
    Promise.all(
      ids.map(async (id) => {
        try {
          const d = await getTeamDetails(id)
          const proximo = (d.matches || [])
            .filter((m) => categoriaStatus(m.status) === 'agendado')
            .sort(porData)[0]
          return { id, nome: d.team?.name_pt || d.team?.name || `Time ${id}`, proximo }
        } catch {
          return { id, nome: `Time ${id}`, proximo: undefined }
        }
      })
    ).then((r) => { if (vivo) setSecundarios(r) })
    return () => { vivo = false }
  }, [favoritos.times, principalId])

  const { aoVivo, proximo, ultimo, proximos5 } = useMemo(() => {
    const aoVivo = matches.filter((m) => categoriaStatus(m.status) === 'ao_vivo').sort(porData)
    const agendados = matches.filter((m) => categoriaStatus(m.status) === 'agendado').sort(porData)
    const finalizados = matches.filter((m) => categoriaStatus(m.status) === 'finalizado').sort((a, b) => porData(b, a))
    return {
      aoVivo,
      proximo: agendados[0],
      ultimo: finalizados[0],
      proximos5: agendados.slice(0, 5),
    }
  }, [matches])

  const posicao = useMemo(() => {
    if (!team || standings.length === 0) return null
    const idx = standings.findIndex((s) => s.team_id === principalId)
    if (idx < 0) return null
    const eu = standings[idx]
    const vizinhos = standings.filter((s) => Math.abs(s.position - eu.position) <= 2)
    return { eu, vizinhos }
  }, [team, standings, principalId])

  const nomeTime = team ? (team.name_pt || team.name) : ''

  return (
    <div className="min-h-screen bg-paper dark:bg-midnight-950">
      <main className="container mx-auto max-w-3xl px-4 py-5">
        {/* Cabeçalho */}
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-ink dark:text-white">
              {principalId ? `Olá, torcedor${nomeTime ? ` de ${nomeTime}` : ''}` : 'ScoreVision'}
            </h1>
            <p className="text-xs text-muted dark:text-slate-400">
              {formatarDataCurtaSP(new Date().toISOString())}
            </p>
          </div>
          {principalId != null && (
            <button
              onClick={() => setPickerAberto(true)}
              className="min-h-[44px] rounded-xl border border-line bg-white px-4 text-sm font-semibold text-brand-deep transition-colors hover:bg-slate-50 dark:border-white/10 dark:bg-midnight-850 dark:text-primary-300 dark:hover:bg-white/5"
            >
              Trocar time
            </button>
          )}
        </div>

        {/* Sem time definido */}
        {montado && principalId == null && !loading && (
          <div className="rounded-2xl border border-line bg-white p-6 text-center dark:border-white/10 dark:bg-midnight-850">
            <Escudo nome="ScoreVision" tamanho={56} className="mx-auto mb-3 h-14 w-14" />
            <h2 className="text-lg font-bold text-ink dark:text-white">Escolha seu time</h2>
            <p className="mx-auto mt-1 max-w-xs text-sm text-muted dark:text-slate-400">
              Acompanhe jogos ao vivo, classificação e próximos compromissos do seu clube na página inicial.
            </p>
            <button
              onClick={() => setPickerAberto(true)}
              className="mt-4 min-h-[44px] rounded-xl bg-brand px-6 text-sm font-bold text-white transition-colors hover:bg-brand-deep"
            >
              Escolher clube
            </button>
          </div>
        )}

        {/* Loading */}
        {loading && principalId != null && (
          <div className="space-y-4">
            <Skeleton className="h-36 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
        )}

        {/* Erro */}
        {!loading && error && principalId != null && (
          <ErrorState message={error} onRetry={carregar} />
        )}

        {/* Conteúdo personalizado */}
        {!loading && !error && principalId != null && team && (
          <div className="space-y-4">
            {/* Jogo ao vivo em destaque */}
            {aoVivo.length > 0 ? (
              <section aria-label="Jogo ao vivo">
                <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-signal-deep dark:text-signal-soft">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute h-full w-full animate-ping rounded-full bg-signal opacity-75" />
                    <span className="relative h-2 w-2 rounded-full bg-signal" />
                  </span>
                  Ao vivo
                </h2>
                <div className="space-y-3">
                  {aoVivo.map((m) => <MatchCard key={m.id} match={m} />)}
                </div>
              </section>
            ) : proximo ? (
              /* Sem jogo ao vivo → próximo com contagem regressiva */
              <section
                aria-label="Próximo jogo"
                className="rounded-2xl border border-line bg-white p-4 dark:border-white/10 dark:bg-midnight-850"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted dark:text-slate-400">
                      Próximo jogo{proximo.league_name ? ` · ${proximo.league_name}` : ''}
                    </p>
                    <Link href={`/jogo/${proximo.id}`} className="mt-1 block">
                      <MatchCard match={proximo} showLeague={false} />
                    </Link>
                  </div>
                </div>
                <p className="mt-3 text-center text-sm font-bold text-brand-deep dark:text-primary-300">
                  {formatarContagem(proximo.scheduled_date, agora)} · {formatarDataHoraSP(proximo.scheduled_date)}
                </p>
              </section>
            ) : (
              <EmptyState
                title="Nenhum jogo agendado"
                description={`Não encontramos partidas futuras de ${nomeTime} na temporada atual.`}
              />
            )}

            {/* Último resultado */}
            {ultimo && (
              <section aria-label="Último resultado">
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted dark:text-slate-400">
                  Último resultado
                </h2>
                <MatchCard match={ultimo} />
              </section>
            )}

            {/* Posição na tabela com vizinhos */}
            {posicao && (
              <section
                aria-label="Posição na classificação"
                className="rounded-2xl border border-line bg-white p-4 dark:border-white/10 dark:bg-midnight-850"
              >
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold uppercase tracking-wide text-muted dark:text-slate-400">
                    Classificação
                  </h2>
                  <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-bold text-brand-deep dark:bg-primary-400/10 dark:text-primary-300">
                    {posicao.eu.position}º lugar
                  </span>
                </div>
                <ul className="space-y-1">
                  {posicao.vizinhos.map((s) => {
                    const eu = s.team_id === principalId
                    return (
                      <li
                        key={s.id}
                        className={cn(
                          'flex items-center gap-3 rounded-xl px-3 py-2',
                          eu && 'bg-brand/10 dark:bg-primary-400/10'
                        )}
                      >
                        <span className="w-6 text-center text-xs font-bold text-muted dark:text-slate-400">{s.position}º</span>
                        <Escudo nome={s.team_name} sigla={s.team_code} logo={s.team_logo} tamanho={24} className="h-6 w-6" />
                        <span className={cn('min-w-0 flex-1 truncate text-sm', eu ? 'font-bold text-ink dark:text-white' : 'text-ink/75 dark:text-slate-300')}>
                          {s.team_name}
                        </span>
                        <span className="text-sm font-bold text-ink dark:text-white">{s.points} pts</span>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}

            {/* Próximos cinco jogos */}
            {proximos5.length > 0 && (
              <section aria-label="Próximos jogos">
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted dark:text-slate-400">
                  Próximos jogos
                </h2>
                <div className="space-y-3">
                  {proximos5.map((m) => <MatchCard key={m.id} match={m} />)}
                </div>
              </section>
            )}

            {/* Times secundários */}
            {secundarios.length > 0 && (
              <section aria-label="Seus outros times">
                <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted dark:text-slate-400">
                  Outros times seguidos
                </h2>
                <div className="space-y-2">
                  {secundarios.map((s) => (
                    <Link
                      key={s.id}
                      href={`/time/${s.id}`}
                      className="flex min-h-[56px] items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 transition-colors hover:border-brand/40 dark:border-white/10 dark:bg-midnight-850"
                    >
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink dark:text-white">{s.nome}</span>
                      <span className="shrink-0 text-xs text-muted dark:text-slate-400">
                        {s.proximo
                          ? `${formatarDataCurtaSP(s.proximo.scheduled_date)} · ${formatarContagem(s.proximo.scheduled_date, agora)}`
                          : 'sem jogo agendado'}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      <EscolherTime
        aberto={pickerAberto}
        onFechar={() => setPickerAberto(false)}
        onEscolher={definirPrincipal}
      />
    </div>
  )
}
