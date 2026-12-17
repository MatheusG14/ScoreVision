'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  getLeagueStandings,
  getMatchesByLeague,
  League,
  Match,
  Standing,
  StandingsMeta,
} from '@/lib/api'
import { ClassificacaoTable } from '@/components/ClassificacaoTable'
import { ChaveamentoView } from '@/components/ChaveamentoView'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { Skeleton } from '@/components/ui/Skeleton'
import { useFavoritos } from '@/lib/favorites'
import { USE_MOCK, mockClassificacao, mockMatchesHoje } from '@/lib/mock/data'
import { formatoParaLiga, zonasParaLiga } from '@/lib/standings'
import { cn } from '@/lib/utils'

interface Props {
  league: League | null
  temporada?: number
}

function formatarData(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

/** Seção completa de classificação: estados, tabela, zonas e chaveamento. */
export function SecaoClassificacao({ league, temporada }: Props) {
  const [standings, setStandings] = useState<Standing[]>([])
  const [meta, setMeta] = useState<StandingsMeta | undefined>(undefined)
  const [matches, setMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(true)
  const [erroFatal, setErroFatal] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const { isTimeFavorito } = useFavoritos()

  const formato = formatoParaLiga(league)
  const zonas = zonasParaLiga(league)

  const carregar = useCallback(() => {
    if (!league) return
    setLoading(true)
    setErroFatal(false)

    const fetchStandings = USE_MOCK
      ? Promise.resolve({
          standings: mockClassificacao(league.id),
          meta: {
            status: (mockClassificacao(league.id).length ? 'ok' : 'empty') as StandingsMeta['status'],
            source: 'db' as const,
          },
        })
      : getLeagueStandings(league.id, temporada)

    const precisaChaveamento = formato !== 'table'
    const fetchMatches = precisaChaveamento
      ? USE_MOCK
        ? Promise.resolve({
            matches: mockMatchesHoje.filter((m) => m.league_id === league.id),
          })
        : getMatchesByLeague(league.id).catch(() => ({ matches: [] }))
      : Promise.resolve({ matches: [] })

    Promise.all([fetchStandings, fetchMatches])
      .then(([s, m]) => {
        setStandings(s.standings || [])
        setMeta(s.meta)
        setMatches(m.matches || [])
      })
      .catch(() => setErroFatal(true))
      .finally(() => setLoading(false))
  }, [league, temporada, formato, tentativa]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    carregar()
  }, [carregar])

  if (!league) {
    return <EmptyState title="Selecione uma liga" description="Escolha um campeonato para ver a classificação." />
  }

  const status = meta?.status
  const timeFavorito = standings.find((s) => isTimeFavorito(s.team_id))?.team_id

  // ---- Formato: mata-mata puro (ex.: Copa do Brasil) ----
  if (formato === 'knockout') {
    return (
      <div className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
        <ChaveamentoView
          matches={matches}
          loading={loading}
          titulo="Chaveamento"
        />
        {status === 'not_started' && !loading && (
          <p className="mt-3 text-center text-xs text-gray-500 dark:text-slate-400">
            {meta?.message || 'A temporada ainda não foi iniciada.'}
          </p>
        )}
      </div>
    )
  }

  // ---- Formato misto (ex.: UCL, Libertadores): tabela da fase de liga + mata-mata ----
  if (formato === 'mixed') {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Fase de liga
          </h3>
          {renderTabela()}
        </div>
        <div className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
          <ChaveamentoView matches={matches} loading={loading} somenteMataMata titulo="Mata-mata" />
        </div>
      </div>
    )
  }

  // ---- Formato tabela ----
  return renderTabela()

  function renderTabela() {
    if (erroFatal) {
      return <ErrorState message="Não foi possível carregar a classificação." onRetry={() => setTentativa((t) => t + 1)} />
    }

    if (status === 'not_started') {
      return (
        <EmptyState
          title="Temporada ainda não iniciada"
          description={meta?.message || `A competição ${meta?.season ? `de ${meta.season}` : ''} ainda não começou.`}
        />
      )
    }

    if (status === 'plan_unavailable') {
      return (
        <EmptyState
          title="Indisponível no plano da API"
          description={meta?.message || 'Este campeonato não está coberto pelo plano atual da API de dados.'}
        />
      )
    }

    if (status === 'error') {
      return <ErrorState message={meta?.message || 'Erro ao buscar classificação.'} onRetry={() => setTentativa((t) => t + 1)} />
    }

    if (status === 'empty' && !loading) {
      return <EmptyState title="Classificação indisponível" description={meta?.message || 'Não há dados de classificação para esta liga/temporada.'} />
    }

    return (
      <div>
        <ClassificacaoTable
          standings={standings}
          loading={loading}
          zonas={zonas}
          timeFavoritoId={timeFavorito}
        />
        {!loading && standings.length > 0 && meta?.updated_at && (
          <p className="mt-2 text-right text-[11px] text-gray-400 dark:text-slate-500">
            {status === 'stale' ? 'Dados salvos · ' : ''}Atualizado em {formatarData(meta.updated_at)}
            {meta.season ? ` · Temporada ${meta.season}` : ''}
          </p>
        )}
        {!loading && status === 'stale' && meta?.message && (
          <p className={cn('mt-1 text-xs text-amber-600 dark:text-amber-400')}>{meta.message}</p>
        )}
      </div>
    )
  }
}
