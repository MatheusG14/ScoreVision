'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { getLiveMatches } from '@/lib/api'
import { usePolling } from '@/lib/usePolling'
import { categoriaStatus } from '@/lib/status'

const ITENS = [
  {
    href: '/partidas',
    label: 'Partidas',
    icone: (ativo: boolean) => (
      <svg viewBox="0 0 24 24" fill={ativo ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={ativo ? 0 : 1.8} className="h-6 w-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    href: '/classificacoes',
    label: 'Classificação',
    icone: (ativo: boolean) => (
      <svg viewBox="0 0 24 24" fill={ativo ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={ativo ? 0 : 1.8} className="h-6 w-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    href: '/ia',
    label: 'IA',
    central: true,
    // Ícone de análise: gráfico de barras com linha de tendência
    icone: (_ativo: boolean) => (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6">
        <path d="M3 3v18h18" opacity="0.35" />
        <path d="M7 15l4-5 3 3 5-7" />
        <circle cx="19" cy="6" r="1.6" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    href: '/times',
    label: 'Times',
    icone: (ativo: boolean) => (
      <svg viewBox="0 0 24 24" fill={ativo ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={ativo ? 0 : 1.8} className="h-6 w-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
]

const MAIS = [
  { href: '/ligas', label: 'Ligas', icon: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064' },
  { href: '/escalacoes', label: 'Escalações', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
  { href: '/favorites', label: 'Favoritos', icon: 'M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z' },
  { href: '/settings', label: 'Configurações', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
]

function isAtiva(pathname: string, href: string): boolean {
  if (href === '/partidas') return pathname === '/partidas' || pathname === '/'
  if (href === '/ia') return pathname === '/ia' || pathname.startsWith('/ia/')
  return pathname === href || pathname.startsWith(`${href}/`)
}

/** Bottom navigation flutuante (pill) — oculta ao rolar p/ baixo */
export function BottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const [visivel, setVisivel] = useState(true)
  const [maisAberto, setMaisAberto] = useState(false)
  const [aoVivo, setAoVivo] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)
  const ultimoY = useRef(0)

  // "Reduzir movimento": usa o símbolo estático no botão IA
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const aplicar = () => setReducedMotion(mq.matches)
    aplicar()
    mq.addEventListener('change', aplicar)
    return () => mq.removeEventListener('change', aplicar)
  }, [])

  // Contador de jogos ao vivo (leve, pausa em aba oculta)
  const contar = useCallback(async () => {
    try {
      const d = await getLiveMatches()
      setAoVivo((d.matches || []).filter((m) => categoriaStatus(m.status) === 'ao_vivo').length)
    } catch { /* silencioso */ }
  }, [])
  usePolling(contar, 30000, [])

  // Esconde ao rolar p/ baixo, mostra ao subir
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY
      const delta = y - ultimoY.current
      if (y < 80) setVisivel(true)
      else if (delta > 8) setVisivel(false)
      else if (delta < -8) setVisivel(true)
      ultimoY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [ultimoY])

  const tocar = (href: string, ativa: boolean) => {
    if (navigator.vibrate) navigator.vibrate(10)
    if (ativa) {
      // Já na aba: volta ao topo (e "refresh" se já estiver no topo)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      router.push(href)
    }
  }

  const itemClass = (ativa: boolean) =>
    cn(
      'relative flex min-h-[44px] min-w-[44px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1.5 transition-all duration-200',
      ativa && 'bg-primary-500/10 text-brand-deep dark:bg-primary-400/10 dark:text-primary-300'
    )

  return (
    <>
      <nav
        role="navigation"
        aria-label="Navegação principal"
        className={cn(
          'fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 transition-transform duration-300',
          visivel ? 'translate-y-0' : 'translate-y-24 pointer-events-none'
        )}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex items-end justify-around rounded-[26px] border border-white/30 bg-white/75 px-2 py-2 shadow-xl shadow-black/5 backdrop-blur-2xl dark:border-white/10 dark:bg-midnight-900/70 dark:shadow-black/30">
          {ITENS.slice(0, 2).map((item) => {
            const ativa = isAtiva(pathname, item.href)
            return (
              <button
                key={item.href}
                onClick={() => tocar(item.href, ativa)}
                aria-label={item.label}
                aria-current={ativa ? 'page' : undefined}
                className={cn(itemClass(ativa), 'text-muted dark:text-slate-400')}
              >
                {item.icone(ativa)}
                <span className={cn('text-[10px] font-semibold', ativa && 'font-bold')}>{item.label}</span>
                {item.href === '/partidas' && aoVivo > 0 && (
                  <span className="absolute right-2 top-1 flex h-2 w-2">
                    <span className="absolute h-full w-full animate-ping rounded-full bg-signal opacity-75" />
                    <span className="relative h-2 w-2 rounded-full bg-signal" />
                  </span>
                )}
              </button>
            )
          })}

          {/* Botão central IA — símbolo da marca (64px) */}
          <Link
            href="/ia"
            aria-label="Análise com IA"
            aria-current={isAtiva(pathname, '/ia') ? 'page' : undefined}
            className="relative mx-1 -mt-8 flex flex-col items-center gap-1"
            onClick={() => navigator.vibrate && navigator.vibrate(10)}
          >
            <span
              className={cn(
                'flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-ink text-white shadow-lg shadow-ink/30 ring-4 transition-all duration-200 dark:border dark:border-white/15',
                isAtiva(pathname, '/ia') ? 'ring-brand' : 'ring-white/90 dark:ring-midnight-900'
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={reducedMotion ? '/scorevision-icone-app.svg' : '/scorevision-ia-rgb.svg'}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover"
                draggable={false}
              />
            </span>
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">IA</span>
            {/* Detalhe laranja da marca */}
            <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-signal ring-2 ring-white dark:ring-midnight-900" aria-hidden="true" />
          </Link>

          {ITENS.slice(3).map((item) => {
            const ativa = isAtiva(pathname, item.href)
            return (
              <button
                key={item.href}
                onClick={() => tocar(item.href, ativa)}
                aria-label={item.label}
                aria-current={ativa ? 'page' : undefined}
                className={cn(itemClass(ativa), 'text-muted dark:text-slate-400')}
              >
                {item.icone(ativa)}
                <span className={cn('text-[10px] font-semibold', ativa && 'font-bold')}>{item.label}</span>
              </button>
            )
          })}

          {/* Mais */}
          <button
            onClick={() => { setMaisAberto(true); navigator.vibrate && navigator.vibrate(10) }}
            aria-label="Mais opções"
            aria-expanded={maisAberto}
            className={cn(itemClass(maisAberto), 'text-muted dark:text-slate-400')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-6 w-6">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            <span className="text-[10px] font-semibold">Mais</span>
          </button>
        </div>
      </nav>

      {/* Bottom sheet "Mais" */}
      {maisAberto && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Mais opções">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMaisAberto(false)} />
          <div className="absolute bottom-0 left-1/2 w-full max-w-md -translate-x-1/2 rounded-t-[28px] border-t border-line bg-white/95 p-4 pb-8 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-midnight-900/95" style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))' }}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-300 dark:bg-white/20" />
            <div className="grid grid-cols-2 gap-3">
              {MAIS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMaisAberto(false)}
                  className="flex items-center gap-3 rounded-xl border border-line bg-white p-4 transition-colors hover:border-primary-300 hover:bg-slate-50 dark:border-white/10 dark:bg-white/[0.03] dark:hover:border-primary-400/40 dark:hover:bg-white/[0.06]"
                >
                  <svg className="h-6 w-6 text-brand-deep dark:text-primary-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d={item.icon} />
                  </svg>
                  <span className="text-sm font-medium text-ink dark:text-slate-100">{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
