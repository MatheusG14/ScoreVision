'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import MatchCard from '@/components/MatchCard'
import Escudo from '@/components/Escudo'
import { Chip } from '@/components/ui/Chip'
import { EmptyState } from '@/components/ui/EmptyState'
import { MatchCardSkeleton } from '@/components/ui/Skeleton'
import {
  getMatchesByDate,
  getLiveMatches,
  getLeagues,
  Match,
  League,
} from '@/lib/api'
import { categoriaStatus, formatMinuto } from '@/lib/status'
import { usePolling } from '@/lib/usePolling'
import { useFavoritos } from '@/lib/favorites'
import { cn } from '@/lib/utils'
import {
  getTodayDate,
  getYesterdayDate,
  getTomorrowDate,
} from '@/lib/utils'

type Filtro = 'todas' | 'ao_vivo' | 'finalizadas' | 'agendadas' | 'favoritos'

const FILTROS: { id: Filtro; label: string }[] = [
  { id: 'todas', label: 'Todas' },
  { id: 'ao_vivo', label: 'Ao vivo' },
  { id: 'finalizadas', label: 'Finalizadas' },
  { id: 'agendadas', label: 'Agendadas' },
  { id: 'favoritos', label: 'Favoritos' },
]

/** Carousel de datas: 7 dias antes/depois de hoje, hoje centralizado */
function SeletorDatas({ valor, onChange }: { valor: string; onChange: (d: string) => void }) {
  const dias = useMemo(() => {
    const lista: { data: string; label: string; diaSemana: string }[] = []
    for (let i = -7; i <= 7; i++) {
      const d = new Date()
      d.setDate(d.getDate() + i)
      lista.push({
        data: d.toISOString().split('T')[0],
        label: d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        diaSemana: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
      })
    }
    return lista
  }, [])

  const scrollRef = useRef<HTMLDivElement>(null)

  // Centraliza "hoje" (ou a data selecionada) no carrossel
  useEffect(() => {
    const el = scrollRef.current?.querySelector('[data-selecionada="true"]')
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' })
  }, [valor])

  const hoje = getTodayDate()

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => onChange(hoje)}
        className={cn(
          'shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors',
          valor === hoje
            ? 'bg-primary-600 text-white'
            : 'bg-white text-gray-700 hover:bg-gray-100 dark:bg-midnight-850 dark:text-slate-300 dark:hover:bg-midnight-800'
        )}
      >
        Hoje
      </button>
      <div ref={scrollRef} className="flex flex-1 items-center gap-1.5 overflow-x-auto pb-1">
        {dias.map((d) => {
          const selecionada = d.data === valor
          const ehHoje = d.data === hoje
          return (
            <button
              key={d.data}
              data-selecionada={selecionada}
              onClick={() => onChange(d.data)}
              className={cn(
                'flex w-14 shrink-0 flex-col items-center rounded-lg border px-1 py-1.5 text-center transition-all',
                selecionada
                  ? 'border-primary-600 bg-primary-600 text-white'
                  : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-white/10 dark:bg-midnight-850 dark:text-slate-300'
              )}
            >
              <span className={cn('text-[10px] uppercase', selecionada ? 'text-primary-100' : 'text-gray-400')}>
                {d.diaSemana}
              </span>
              <span className={cn('text-sm font-bold', ehHoje && !selecionada && 'text-primary-600 dark:text-primary-400')}>
                {d.label}
              </span>
            </button>
          )
        })}
      </div>
      <input
        type="date"
        value={valor}
        onChange={(e) => e.target.value && onChange(e.target.value)}
        className="hidden shrink-0 rounded-lg border border-gray-300 bg-white px-2 py-2 text-xs dark:border-white/10 dark:bg-midnight-850 dark:text-white sm:block"
        aria-label="Escolher data"
      />
    </div>
  )
}

function PartidasContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const dataParam = searchParams.get('data')
  const ligaParam = searchParams.get('liga')
  const filtroParam = searchParams.get('filtro') as Filtro | null

  const [data, setData] = useState(dataParam || getTodayDate())
  const [filtro, setFiltro] = useState<Filtro>(filtroParam || 'todas')
  const [ligaId, setLigaId] = useState<number | null>(ligaParam ? parseInt(ligaParam) : null)
  const [matches, setMatches] = useState<Match[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [leagues, setLeagues] = useState<League[]>([])
  const [liveCount, setLiveCount] = useState(0)
  const [liveStale, setLiveStale] = useState(false)
  const temDados = useRef(false)

  const { favoritos, isTimeFavorito } = useFavoritos()

  // Sincroniza estado com a URL (filtros sobrevivem a reload/voltar)
  useEffect(() => {
    const params = new URLSearchParams()
    if (data !== getTodayDate()) params.set('data', data)
    if (ligaId) params.set('liga', String(ligaId))
    if (filtro !== 'todas') params.set('filtro', filtro)
    const qs = params.toString()
    router.replace(`/partidas${qs ? `?${qs}` : ''}`, { scroll: false })
  }, [data, ligaId, filtro, router])

  // Ligas para o filtro
  useEffect(() => {
    getLeagues()
      .then((d) => setLeagues(d.leagues || []))
      .catch(() => {})
  }, [])

  // Partidas do dia
  const carregar = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const d = await getMatchesByDate(data)
      setMatches(d.matches || [])
      temDados.current = true
    } catch {
      if (temDados.current) {
        setError('Dados desatualizados — exibindo última carga.')
      } else {
        setError('Não foi possível carregar as partidas.')
      }
    } finally {
      setLoading(false)
    }
  }, [data])

  usePolling(carregar, 60000, [data])

  // Contador ao vivo (polling 20s, pausa em aba oculta)
  const atualizarAoVivo = useCallback(async () => {
    try {
      const d = await getLiveMatches()
      const vivos = (d.matches || []).filter((m) => categoriaStatus(m.status) === 'ao_vivo')
      setLiveCount(vivos.length)
      setLiveStale(false)
    } catch {
      setLiveStale(true)
    }
  }, [])

  usePolling(atualizarAoVivo, 20000, [])

  // Filtragem
  const filtrados = useMemo(() => {
    return matches.filter((m) => {
      const cat = categoriaStatus(m.status)
      switch (filtro) {
        case 'ao_vivo':
          if (cat !== 'ao_vivo') return false
          break
        case 'finalizadas':
          if (cat !== 'finalizado') return false
          break
        case 'agendadas':
          if (cat !== 'agendado') return false
          break
        case 'favoritos':
          if (!isTimeFavorito(m.home_team_id) && !isTimeFavorito(m.away_team_id)) return false
          break
      }
      if (ligaId && m.league_id !== ligaId) return false
      return true
    })
  }, [matches, filtro, ligaId, isTimeFavorito])

  // Ordenação: favoritos → ao vivo → horário/data
  const ordenados = useMemo(() => {
    const peso = (m: Match) => {
      let p = 0
      if (isTimeFavorito(m.home_team_id) || isTimeFavorito(m.away_team_id)) p -= 1000
      if (categoriaStatus(m.status) === 'ao_vivo') p -= 500
      return p
    }
    return [...filtrados].sort((a, b) => {
      const dp = peso(a) - peso(b)
      if (dp !== 0) return dp
      return new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime()
    })
  }, [filtrados, isTimeFavorito])

  // Agrupar por liga
  const grupos = useMemo(() => {
    const acc: Record<string, { liga?: League; jogos: Match[] }> = {}
    for (const m of ordenados) {
      const key = m.league_name || 'Outros'
      if (!acc[key]) {
        const liga = leagues.find((l) => l.name === m.league_name || l.name_pt === m.league_name)
        acc[key] = { liga, jogos: [] }
      }
      acc[key].jogos.push(m)
    }
    return Object.entries(acc)
  }, [ordenados, leagues])

  const ligasDisponiveis = useMemo(() => {
    const ids = new Set(matches.map((m) => m.league_id))
    return leagues.filter((l) => ids.has(l.id))
  }, [matches, leagues])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-midnight-950">
      <main className="container mx-auto px-4 py-4">
        {/* Cabeçalho */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Partidas</h1>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              {data === getTodayDate() ? 'Jogos de hoje' : new Date(`${data}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {liveStale && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                Dados desatualizados
              </span>
            )}
            {liveCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-signal/10 px-3 py-1 text-xs font-bold text-signal-deep dark:bg-signal/15 dark:text-signal-soft">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-signal opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-signal" />
                </span>
                {liveCount} ao vivo
              </span>
            )}
          </div>
        </div>

        {/* Carrossel de datas */}
        <div className="mb-4">
          <SeletorDatas valor={data} onChange={setData} />
        </div>

        {/* Filtros */}
        <div className="mb-4 flex flex-col gap-2">
          <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrar por status">
            {FILTROS.map((f) => (
              <Chip
                key={f.id}
                active={filtro === f.id}
                variant={f.id === 'ao_vivo' ? 'live' : 'default'}
                onClick={() => setFiltro(f.id)}
              >
                {f.label}
                {f.id === 'ao_vivo' && liveCount > 0 && ` (${liveCount})`}
              </Chip>
            ))}
          </div>
          {ligasDisponiveis.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrar por liga">
              <Chip active={ligaId === null} onClick={() => setLigaId(null)}>Todas as ligas</Chip>
              {ligasDisponiveis.map((l) => (
                <Chip key={l.id} active={ligaId === l.id} onClick={() => setLigaId(ligaId === l.id ? null : l.id)}>
                  <span className="flex items-center gap-1.5">
                    {l.logo_url && <Escudo nome={l.name} logo={l.logo_url} tamanho={16} className="h-4 w-4" />}
                    {l.name_pt || l.name}
                  </span>
                </Chip>
              ))}
            </div>
          )}
        </div>

        {/* Aviso de erro/stale */}
        {error && (
          <div role="alert" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-300">
            {error}
          </div>
        )}

        {/* Lista */}
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <MatchCardSkeleton key={i} />
            ))}
          </div>
        ) : grupos.length === 0 ? (
          <EmptyState
            title="Nenhuma partida encontrada"
            description={
              filtro === 'favoritos'
                ? 'Você ainda não tem times favoritados. Toque na estrela em um time para vê-lo aqui.'
                : 'Não há jogos para esta data/filtro. Tente outra data ou remova filtros.'
            }
          />
        ) : (
          <div className="space-y-6">
            {grupos.map(([ligaNome, grupo]) => (
              <section key={ligaNome} aria-label={ligaNome}>
                <div className="mb-3 flex items-center gap-2">
                  {grupo.liga?.logo_url && (
                    <img
                      src={grupo.liga.logo_url}
                      alt=""
                      className="h-5 w-5 rounded object-contain"
                      loading="lazy"
                    />
                  )}
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                    {ligaNome}
                  </h2>
                  <span className="text-xs text-gray-400">({grupo.jogos.length})</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {grupo.jogos.map((match) => (
                    <MatchCard key={match.id} match={match} showLeague={false} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default function PartidasPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <MatchCardSkeleton key={i} />
          ))}
        </div>
      }
    >
      <PartidasContent />
    </Suspense>
  )
}
