'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getLeagueStandings, getLeagues, League } from '@/lib/api'
import { ClassificacaoTable } from '@/components/ClassificacaoTable'
import Escudo from '@/components/Escudo'
import { Chip } from '@/components/ui/Chip'
import { ErrorState } from '@/components/ui/EmptyState'
import { useFavoritos } from '@/lib/favorites'
import { USE_MOCK, mockClassificacao, mockLeagues } from '@/lib/mock/data'
import { cn } from '@/lib/utils'

interface Props {
  ligaId?: number
  temporada?: number
}

/** Visão completa de classificação: seletor de liga/temporada + tabela */
export function ClassificacaoView({ ligaId: ligaIdProp, temporada }: Props) {
  const [leagues, setLeagues] = useState<League[]>([])
  const [ligaId, setLigaId] = useState<number | undefined>(ligaIdProp)
  const [temporadaSel, setTemporadaSel] = useState<number | undefined>(temporada)
  const [standings, setStandings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const { favoritos, isTimeFavorito } = useFavoritos()

  useEffect(() => {
    const fetch = USE_MOCK ? Promise.resolve({ leagues: mockLeagues }) : getLeagues()
    fetch
      .then((d) => {
        const ligas = d.leagues || []
        setLeagues(ligas)
        if (!ligaId && ligas.length > 0) setLigaId(ligas[0].id)
      })
      .catch(() => {})
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ligaId) return
    setLoading(true)
    setError(false)
    const fetch = USE_MOCK
      ? Promise.resolve({ standings: mockClassificacao(ligaId) })
      : getLeagueStandings(ligaId, temporadaSel)
    fetch
      .then((d) => setStandings(d.standings || []))
      .catch(() => setError(true))
      .finally(() => setLoading(false))
  }, [ligaId, temporadaSel])

  const ligaAtual = leagues.find((l) => l.id === ligaId)
  const temporadas = ligaAtual?.season ? [ligaAtual.season, ligaAtual.season - 1] : []
  const timeFavorito = standings.find((s) => isTimeFavorito(s.team_id))?.team_id

  return (
    <div className="space-y-4">
      {/* Seletor de liga */}
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Selecionar liga">
        {leagues.map((l) => (
          <Chip
            key={l.id}
            active={l.id === ligaId}
            onClick={() => setLigaId(l.id)}
          >
            <span className="flex items-center gap-1.5">
              {l.logo_url && <Escudo nome={l.name} logo={l.logo_url} tamanho={16} className="h-4 w-4" />}
              {l.name_pt || l.name}
            </span>
          </Chip>
        ))}
      </div>

      {/* Temporada + favorito */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {temporadas.map((t) => (
            <button
              key={t}
              onClick={() => setTemporadaSel(t === temporadaSel ? undefined : t)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                temporadaSel === t
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-100 dark:bg-midnight-850 dark:text-slate-400 dark:hover:bg-midnight-800'
              )}
            >
              {t}
            </button>
          ))}
        </div>
        {ligaId && (
          <Link
            href={`/liga/${ligaId}`}
            className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
          >
            Ver página da liga →
          </Link>
        )}
      </div>

      {error ? (
        <ErrorState message="Não foi possível carregar a classificação." onRetry={() => setTemporadaSel((t) => t)} />
      ) : (
        <ClassificacaoTable
          standings={standings}
          loading={loading}
          timeFavoritoId={timeFavorito}
        />
      )}
    </div>
  )
}
