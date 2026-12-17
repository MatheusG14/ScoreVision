'use client'

import { Match } from '@/lib/api'
import Escudo from '@/components/Escudo'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { agruparPartidasPorFase } from '@/lib/standings'
import { cn } from '@/lib/utils'

interface Props {
  matches: Match[]
  loading?: boolean
  /** Quando true, exibe apenas fases de mata-mata (ex.: UCL fase de liga + mata-mata) */
  somenteMataMata?: boolean
  titulo?: string
}

function vencedor(m: Match): 'home' | 'away' | null {
  if (!['FT', 'AET', 'PEN', 'AWD'].includes(m.status)) return null
  if (m.home_score > m.away_score) return 'home'
  if (m.away_score > m.home_score) return 'away'
  return null
}

function LinhaPartida({ m }: { m: Match }) {
  const v = vencedor(m)
  const finalizado = ['FT', 'AET', 'PEN', 'AWD'].includes(m.status)
  const aoVivo = ['LIVE', 'HT'].includes(m.status)

  const lado = (
    nome: string | undefined,
    logo: string | undefined,
    ehVencedor: boolean,
    ladoDir: boolean
  ) => (
    <span
      className={cn(
        'flex min-w-0 flex-1 items-center gap-2',
        ladoDir && 'flex-row-reverse text-right',
        ehVencedor && 'font-semibold'
      )}
    >
      <Escudo nome={nome} logo={logo} tamanho={22} className="h-[22px] w-[22px] shrink-0" />
      <span
        className={cn(
          'truncate text-sm',
          ehVencedor ? 'text-gray-900 dark:text-white' : 'text-gray-600 dark:text-slate-300'
        )}
      >
        {nome || 'A definir'}
      </span>
    </span>
  )

  return (
    <div className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-midnight-850">
      {lado(m.home_team_name, m.home_team_logo, v === 'home', false)}
      <span className="flex w-16 shrink-0 flex-col items-center">
        {finalizado || aoVivo ? (
          <>
            <span
              className={cn(
                'font-mono text-xs font-bold tabular-nums',
                aoVivo ? 'text-signal-500' : 'text-gray-700 dark:text-slate-200'
              )}
            >
              {m.home_score}–{m.away_score}
            </span>
            {aoVivo && <span className="text-[9px] font-bold uppercase text-signal-500">Ao vivo</span>}
          </>
        ) : (
          <span className="text-[10px] text-gray-400 dark:text-slate-500">
            {m.scheduled_date
              ? new Date(m.scheduled_date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
              : '—'}
          </span>
        )}
      </span>
      {lado(m.away_team_name, m.away_team_logo, v === 'away', true)}
    </div>
  )
}

export function ChaveamentoView({ matches, loading, somenteMataMata, titulo }: Props) {
  const fases = agruparPartidasPorFase(matches, somenteMataMata)

  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ))}
      </div>
    )
  }

  if (fases.length === 0) {
    return (
      <EmptyState
        title="Chaveamento indisponível"
        description="Nenhuma partida de mata-mata encontrada para esta competição."
      />
    )
  }

  return (
    <div className="space-y-5">
      {titulo && <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">{titulo}</h3>}
      {fases.map((fase) => (
        <section key={fase.nome}>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            {fase.nome}
          </h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {fase.jogos.map((m) => <LinhaPartida key={m.id} m={m} />)}
          </div>
        </section>
      ))}
    </div>
  )
}
