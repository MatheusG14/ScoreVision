'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getLeagues, League } from '@/lib/api'
import Escudo from '@/components/Escudo'
import { Chip } from '@/components/ui/Chip'
import { SecaoClassificacao } from '@/components/SecaoClassificacao'
import { USE_MOCK, mockLeagues } from '@/lib/mock/data'
import { cn } from '@/lib/utils'

interface Props {
  ligaId?: number
  temporada?: number
}

/** Visão completa de classificação: seletor de liga/temporada + seção de dados */
export function ClassificacaoView({ ligaId: ligaIdProp, temporada }: Props) {
  const [leagues, setLeagues] = useState<League[]>([])
  const [ligaId, setLigaId] = useState<number | undefined>(ligaIdProp)
  const [temporadaSel, setTemporadaSel] = useState<number | undefined>(temporada)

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

  const ligaAtual = leagues.find((l) => l.id === ligaId)
  const temporadas = ligaAtual?.season ? [ligaAtual.season, ligaAtual.season - 1] : []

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

      <SecaoClassificacao league={ligaAtual ?? null} temporada={temporadaSel} />
    </div>
  )
}
