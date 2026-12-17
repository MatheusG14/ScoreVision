'use client'

import { useEffect, useMemo, useState } from 'react'
import { getTeams, Team } from '@/lib/api'
import Escudo from '@/components/Escudo'
import { Skeleton } from '@/components/ui/Skeleton'
import { marcarEscolhaTime } from '@/lib/meuTime'
import { BottomSheet } from '@/components/ui/BottomSheet'
import { cn } from '@/lib/utils'

interface Props {
  aberto: boolean
  onFechar: () => void
  onEscolher: (teamId: number) => void
  titulo?: string
}

/** Modal de escolha do clube — busca por nome, escudos reais, botão pular. */
export function EscolherTime({ aberto, onFechar, onEscolher, titulo = 'Escolha seu time' }: Props) {
  const [times, setTimes] = useState<Team[]>([])
  const [busca, setBusca] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    if (!aberto || times.length > 0) return
    setLoading(true)
    setErro(false)
    getTeams()
      .then((d) => setTimes(d.teams || []))
      .catch(() => setErro(true))
      .finally(() => setLoading(false))
  }, [aberto, times.length])

  useEffect(() => {
    if (aberto) setBusca('')
  }, [aberto])

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase()
    const ordenados = [...times].sort((a, b) => (a.name_pt || a.name).localeCompare(b.name_pt || b.name, 'pt-BR'))
    if (!q) return ordenados.slice(0, 60)
    return ordenados.filter((t) =>
      (t.name_pt || t.name).toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      (t.code || '').toLowerCase().includes(q)
    ).slice(0, 60)
  }, [times, busca])

  const pular = () => {
    marcarEscolhaTime()
    onFechar()
  }

  const escolher = (id: number) => {
    marcarEscolhaTime()
    onEscolher(id)
    onFechar()
  }

  return (
    <BottomSheet aberto={aberto} onFechar={pular} titulo={titulo}>
      <div className="pt-1">
        {/* Busca fixa no topo enquanto a lista rola */}
        <div className="sticky top-0 z-10 -mx-5 bg-white/95 px-5 pb-2 pt-1 backdrop-blur dark:bg-midnight-900/95">
          <label htmlFor="busca-time" className="sr-only">Buscar time</label>
          <input
            id="busca-time"
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome ou apelido…"
            autoFocus
            className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-paper px-4 text-base sm:text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
          />
          <button
            type="button"
            onClick={pular}
            className="mt-1 min-h-[36px] w-full rounded-lg text-sm font-medium text-muted transition-colors hover:bg-slate-100 hover:text-ink dark:hover:bg-white/5 dark:hover:text-white"
          >
            Agora não — continuar sem time
          </button>
        </div>

        <div className="-mx-5" role="listbox" aria-label="Times disponíveis">
          {loading ? (
            <div className="space-y-2 p-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-xl p-2">
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <Skeleton className="h-4 w-32" />
                </div>
              ))}
            </div>
          ) : erro ? (
            <p className="p-4 text-center text-sm text-muted">Não foi possível carregar os times. Tente novamente.</p>
          ) : filtrados.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted">Nenhum time encontrado para “{busca}”.</p>
          ) : (
            filtrados.map((t) => {
              const nome = t.name_pt || t.name
              return (
                <button
                  key={t.id}
                  role="option"
                  aria-selected={false}
                  onClick={() => escolher(t.id)}
                  className={cn(
                    'flex min-h-[56px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors',
                    'hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none dark:hover:bg-white/[0.05] dark:focus-visible:bg-white/[0.05]'
                  )}
                >
                  <Escudo nome={nome} sigla={t.code} logo={t.logo_url} tamanho={40} className="h-10 w-10 shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink dark:text-white">{nome}</span>
                    <span className="block truncate text-xs text-muted dark:text-slate-400">
                      {[t.country, t.code].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                </button>
              )
            })
          )}
        </div>
      </div>
    </BottomSheet>
  )
}
