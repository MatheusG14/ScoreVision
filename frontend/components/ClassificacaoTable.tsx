'use client'

import { useMemo, useState } from 'react'
import Escudo from '@/components/Escudo'
import { Tabs } from '@/components/ui/Tabs'
import { Skeleton, TableRowSkeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { cn } from '@/lib/utils'
import type { Standing } from '@/lib/api'

// --------------------------------------------
// Zonas de classificação configuráveis por liga
// (faixas de posições → rótulo/estilo)
// --------------------------------------------

export interface ZonaConfig {
  /** Posições inclusivas [inicio, fim] */
  de: number
  ate: number
  label: string
  classes: string
}

export const ZONAS_PADRAO: ZonaConfig[] = [
  { de: 1, ate: 4, label: 'Libertadores', classes: 'bg-blue-500' },
  { de: 5, ate: 6, label: 'Pré-Libertadores', classes: 'bg-cyan-400' },
  { de: 7, ate: 8, label: 'Sul-Americana', classes: 'bg-orange-400' },
  { de: 17, ate: 20, label: 'Rebaixamento', classes: 'bg-red-500' },
]

const CORES_FORMA: Record<string, string> = {
  V: 'bg-green-500',
  E: 'bg-yellow-400',
  D: 'bg-red-500',
  W: 'bg-green-500',
}

function bolaForma(letra: string, idx: number, tooltip?: string) {
  return (
    <span
      key={idx}
      title={tooltip}
      className={cn('inline-block h-2.5 w-2.5 rounded-full', CORES_FORMA[letra] ?? 'bg-gray-300')}
    />
  )
}

type Coluna = 'posicao' | 'time' | 'j' | 'v' | 'e' | 'd' | 'gp' | 'gc' | 'sg' | 'pts'

interface Props {
  standings: Standing[]
  loading?: boolean
  zonas?: ZonaConfig[]
  /** ID do time favorito para destacar */
  timeFavoritoId?: number
  compact?: boolean
}

export function ClassificacaoTable({ standings, loading, zonas = ZONAS_PADRAO, timeFavoritoId, compact }: Props) {
  const [aba, setAba] = useState<'geral' | 'casa' | 'fora'>('geral')
  const [ordenacao, setOrdenacao] = useState<{ col: Coluna; dir: 1 | -1 }>({ col: 'posicao', dir: 1 })

  const dados = useMemo(() => {
    if (aba === 'casa') {
      return standings.map((s) => ({ ...s, _j: s.home_played, _v: s.home_won, _e: s.home_draw, _d: s.home_lost, _gp: s.home_goals_for, _gc: s.home_goals_against }))
    }
    if (aba === 'fora') {
      return standings.map((s) => ({ ...s, _j: s.away_played, _v: s.away_won, _e: s.away_draw, _d: s.away_lost, _gp: s.away_goals_for, _gc: s.away_goals_against }))
    }
    return standings.map((s) => ({ ...s, _j: s.played, _v: s.won, _e: s.draw, _d: s.lost, _gp: s.goals_for, _gc: s.goals_against }))
  }, [standings, aba])

  const ordenados = useMemo(() => {
    const get = (s: any): number | string => {
      switch (ordenacao.col) {
        case 'posicao': return s.position
        case 'time': return s.team_name || ''
        case 'j': return s._j
        case 'v': return s._v
        case 'e': return s._e
        case 'd': return s._d
        case 'gp': return s._gp
        case 'gc': return s._gc
        case 'sg': return s._gp - s._gc
        case 'pts': return s.points
        default: return 0
      }
    }
    return [...dados].sort((a, b) => {
      const va = get(a); const vb = get(b)
      if (typeof va === 'string' || typeof vb === 'string') {
        return String(va).localeCompare(String(vb), 'pt-BR') * ordenacao.dir
      }
      return (va - vb) * ordenacao.dir
    })
  }, [dados, ordenacao])

  const clicarColuna = (col: Coluna) => {
    setOrdenacao((prev) =>
      prev.col === col ? { col, dir: prev.dir === 1 ? -1 : 1 } : { col, dir: col === 'posicao' ? 1 : -1 }
    )
  }

  const th = (col: Coluna, label: string, align: 'left' | 'center' = 'center') => (
    <th
      onClick={() => clicarColuna(col)}
      className={cn(
        'cursor-pointer select-none px-2 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500 hover:text-gray-800 dark:text-slate-400 dark:hover:text-slate-200',
        align === 'center' ? 'text-center' : 'text-left'
      )}
    >
      {label}
      {ordenacao.col === col && <span className="ml-0.5">{ordenacao.dir === 1 ? '↑' : '↓'}</span>}
    </th>
  )

  if (loading) {
    return (
      <div className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
        <div className="mb-4 flex gap-2">{['Geral', 'Casa', 'Fora'].map((t) => <Skeleton key={t} className="h-8 w-20" />)}</div>
        <table className="w-full"><tbody>{Array.from({ length: 10 }).map((_, i) => <TableRowSkeleton key={i} cols={compact ? 7 : 10} />)}</tbody></table>
      </div>
    )
  }

  if (!standings.length) {
    return <EmptyState title="Classificação indisponível" description="Não há dados de classificação para esta liga/temporada." />
  }

  return (
    <div className="rounded-lg border bg-white dark:border-white/10 dark:bg-midnight-850">
      {/* Abas Casa/Fora */}
      <div className="border-b border-gray-200 px-4 pt-3 dark:border-white/10">
        <Tabs
          tabs={[
            { id: 'geral', label: 'Geral' },
            { id: 'casa', label: 'Casa' },
            { id: 'fora', label: 'Fora' },
          ]}
          active={aba}
          onChange={(id) => setAba(id as typeof aba)}
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-white/10">
              {th('posicao', '#', 'center')}
              {th('time', 'Clube', 'left')}
              {!compact && th('j', 'J')}
              {!compact && th('v', 'V')}
              {!compact && th('e', 'E')}
              {!compact && th('d', 'D')}
              {th('gp', 'GP')}
              {!compact && th('gc', 'GC')}
              {th('sg', 'SG')}
              {th('pts', 'Pts')}
              {!compact && <th className="px-2 py-2 text-center text-xs font-semibold uppercase text-gray-500">Últimos 5</th>}
            </tr>
          </thead>
          <tbody>
            {ordenados.map((s) => {
              const zona = zonas.find((z) => s.position >= z.de && s.position <= z.ate)
              const favorito = timeFavoritoId === s.team_id
              const forma = (s.form || '').toUpperCase().slice(-5).split('')
              return (
                <tr
                  key={s.id}
                  className={cn(
                    'border-b border-gray-100 transition-colors last:border-0 hover:bg-gray-50 dark:border-white/10 dark:hover:bg-midnight-800/50',
                    favorito && 'bg-primary-50/60 dark:bg-primary-950/20'
                  )}
                >
                  <td className="px-2 py-2.5 text-center">
                    <span
                      className={cn(
                        'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold',
                        s.position <= 4
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : s.position >= (standings.length - 3)
                            ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                            : 'text-gray-600 dark:text-slate-400',
                        zona && zona.label === 'Rebaixamento' && 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300',
                        zona && zona.label === 'Libertadores' && 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      )}
                    >
                      {s.position}
                    </span>
                  </td>
                  <td className="px-2 py-2.5">
                    <span className="flex items-center gap-2">
                      <Escudo nome={s.team_name} sigla={s.team_code} logo={s.team_logo} tamanho={20} className="h-5 w-5" />
                      <span className={cn('font-medium', favorito && 'text-primary-700 dark:text-primary-300')}>
                        {s.team_name}
                        {favorito && <span className="ml-1 text-xs" title="Time favorito">★</span>}
                      </span>
                    </span>
                  </td>
                  {!compact && <td className="px-2 py-2.5 text-center text-gray-600 dark:text-slate-400">{s._j}</td>}
                  {!compact && <td className="px-2 py-2.5 text-center text-green-600 dark:text-green-400">{s._v}</td>}
                  {!compact && <td className="px-2 py-2.5 text-center text-yellow-600 dark:text-yellow-400">{s._e}</td>}
                  {!compact && <td className="px-2 py-2.5 text-center text-red-600 dark:text-red-400">{s._d}</td>}
                  <td className="px-2 py-2.5 text-center">{s._gp}</td>
                  {!compact && <td className="px-2 py-2.5 text-center text-gray-600 dark:text-slate-400">{s._gc}</td>}
                  <td className="px-2 py-2.5 text-center font-mono">
                    {s._gp - s._gc > 0 ? `+${s._gp - s._gc}` : s._gp - s._gc}
                  </td>
                  <td className="px-2 py-2.5 text-center font-bold">{s.points}</td>
                  {!compact && (
                    <td className="px-2 py-2.5">
                      <span className="flex justify-center gap-1">
                        {forma.length > 0
                          ? forma.map((f, i) => bolaForma(f, i))
                          : <span className="text-xs text-gray-300">—</span>}
                      </span>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Legenda de zonas */}
      {zonas.length > 0 && (
        <div className="flex flex-wrap gap-3 border-t border-gray-200 px-4 py-3 text-xs text-gray-500 dark:border-white/10 dark:text-slate-400">
          {zonas.map((z) => (
            <span key={z.label} className="flex items-center gap-1.5">
              <span className={cn('h-2 w-2 rounded-sm', z.classes)} />
              {z.label} ({z.de}–{z.ate}º)
            </span>
          ))}
          <span className="ml-auto">Critérios: pontos → saldo de gols → gols pró → confronto direto</span>
        </div>
      )}
    </div>
  )
}
