'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { getMatchesByDate, getMatchLineups, Match, Lineup } from '@/lib/api'
import Escudo from '@/components/Escudo'
import { EscalacaoCampo } from '@/components/EscalacaoCampo'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState, ErrorState } from '@/components/ui/EmptyState'
import { usePolling } from '@/lib/usePolling'
import { categoriaStatus } from '@/lib/status'
import { USE_MOCK, mockDetalheJogo, mockPartidasPorData } from '@/lib/mock/data'
import { getTodayDate } from '@/lib/utils'

interface JogoComEscalacao {
  match: Match
  lineups: Lineup[]
}

export default function EscalacoesPage() {
  const [jogos, setJogos] = useState<JogoComEscalacao[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [somenteComEscalacao, setSomenteComEscalacao] = useState(false)

  const carregar = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      let partidas: Match[] = []
      if (USE_MOCK) {
        partidas = mockPartidasPorData(getTodayDate())
      } else {
        const d = await getMatchesByDate(getTodayDate())
        partidas = d.matches || []
      }

      // Busca escalações apenas de jogos que podem tê-las (não cancelados/adiados)
      const elegiveis = partidas.filter((m) => !['AWD', 'CANCELLED'].includes(m.status))

      const resultados = await Promise.allSettled(
        elegiveis.map(async (m) => {
          if (USE_MOCK) {
            const d = mockDetalheJogo(m.id)
            return { match: m, lineups: d.lineups as Lineup[] }
          }
          const d = await getMatchLineups(m.id)
          const lineups = (d.lineups || []) as Lineup[]
          return lineups.length > 0 ? { match: m, lineups } : null
        })
      )

      const comEscalacao = resultados
        .map((r) => (r.status === 'fulfilled' ? r.value : null))
        .filter((x): x is JogoComEscalacao => x !== null && x.lineups.length > 0)

      setJogos(comEscalacao)
    } catch {
      setError('Não foi possível carregar as escalações.')
    } finally {
      setLoading(false)
    }
  }, [])

  usePolling(carregar, 120000, []) // escalações mudam pouco — 2min

  const exibidos = somenteComEscalacao ? jogos : jogos

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      <main className="container mx-auto max-w-5xl px-4 py-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Escalações</h1>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Jogos de hoje com escalação divulgada
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600 dark:text-slate-400">
            <input
              type="checkbox"
              checked={somenteComEscalacao}
              onChange={(e) => setSomenteComEscalacao(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300"
            />
            Somente com escalação
          </label>
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-64 w-full" />)}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={carregar} />
        ) : exibidos.length === 0 ? (
          <EmptyState
            title="Nenhuma escalação disponível"
            description="As escalações dos jogos de hoje ainda não foram divulgadas ou não há jogos hoje."
          />
        ) : (
          <div className="space-y-6">
            {exibidos.map(({ match, lineups }) => {
              const aoVivo = categoriaStatus(match.status) === 'ao_vivo'
              return (
                <section
                  key={match.id}
                  className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850"
                >
                  {/* Cabeçalho do jogo */}
                  <div className="mb-4 flex items-center justify-between">
                    <Link href={`/jogo/${match.id}`} className="flex items-center gap-2 text-sm font-semibold hover:text-primary-600">
                      <span>{match.home_team_name}</span>
                      <span className="text-gray-400">
                        {match.home_score} - {match.away_score}
                      </span>
                      <span>{match.away_team_name}</span>
                    </Link>
                    <Badge
                      status={match.status === 'HT' ? 'INTERVALO' : aoVivo ? 'AO_VIVO' : 'FINALIZADO'}
                      minuto={match.minute}
                    />
                  </div>

                  {/* Campos lado a lado */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {lineups.map((lineup) => {
                      const titulares = (lineup.players || []).filter((p) => p.is_starting)
                      const reservas = (lineup.players || []).filter((p) => !p.is_starting)
                      return (
                        <div key={lineup.id} className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-2 text-sm font-semibold">
                              <Escudo nome={lineup.team_name} tamanho={24} className="h-6 w-6" />
                              {lineup.team_name}
                            </span>
                            <span className="text-xs text-gray-500">
                              {lineup.formation || 'Formação N/D'}
                              {lineup.coach_name && ` · ${lineup.coach_name}`}
                            </span>
                          </div>
                          <div className="flex justify-center">
                            <EscalacaoCampo
                              formacao={lineup.formation}
                              titulares={titulares}
                              className="max-w-[240px]"
                            />
                          </div>
                          {reservas.length > 0 && (
                            <details className="text-xs">
                              <summary className="cursor-pointer text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                                Reservas ({reservas.length})
                              </summary>
                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {reservas.map((p) => (
                                  <span key={p.id} className="rounded-full bg-gray-100 px-2 py-0.5 dark:bg-midnight-800">
                                    {p.shirt_number ? `#${p.shirt_number} ` : ''}{p.player_name}
                                  </span>
                                ))}
                              </div>
                            </details>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
