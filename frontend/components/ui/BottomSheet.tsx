'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { useReducedMotion } from '@/lib/useReducedMotion'

interface BottomSheetProps {
  aberto: boolean
  onFechar: () => void
  titulo?: string
  children: React.ReactNode
  /** Altura máxima do painel (default 85dvh) */
  maxAltura?: string
}

const DURACAO_SAIDA = 160

/**
 * Bottom sheet único do app: surge de baixo com mola, fecha por arraste,
 * toque fora, botão X e Esc. Vidro, safe-area, foco preso e teclado-aware.
 * No desktop fica centralizado na parte inferior (max 480px).
 */
export function BottomSheet({ aberto, onFechar, titulo, children, maxAltura = '85dvh' }: BottomSheetProps) {
  const reduced = useReducedMotion()
  const painelRef = useRef<HTMLDivElement>(null)
  const onFecharRef = useRef(onFechar)
  onFecharRef.current = onFechar

  const [fechando, setFechando] = useState(false)
  const [visivel, setVisivel] = useState(false) // fade do modo "reduzir movimento"
  const [dy, setDy] = useState(0) // deslocamento do arraste (px)
  const [arrastando, setArrastando] = useState(false)
  const fechandoRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const focoAnterior = useRef<Element | null>(null)
  const drag = useRef<{ y: number; t: number; dy: number; vel: number } | null>(null)

  // Teclado virtual: overlay acompanha o visualViewport para o sheet ficar acima dele
  const [vv, setVv] = useState<{ top: number; height: number } | null>(null)
  useEffect(() => {
    const v = window.visualViewport
    if (!v) return
    const medir = () => setVv({ top: v.offsetTop, height: v.height })
    medir()
    v.addEventListener('resize', medir)
    v.addEventListener('scroll', medir)
    return () => {
      v.removeEventListener('resize', medir)
      v.removeEventListener('scroll', medir)
    }
  }, [])

  const requestClose = useCallback(() => {
    if (fechandoRef.current) return
    fechandoRef.current = true
    setFechando(true)
    if (reduced) setVisivel(false)
    timerRef.current = setTimeout(() => {
      timerRef.current = null
      onFecharRef.current()
    }, DURACAO_SAIDA)
  }, [reduced])

  // Sincroniza fases de entrada/saída com a prop `aberto`
  useEffect(() => {
    if (aberto) {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      fechandoRef.current = false
      setFechando(false)
      setDy(0)
      if (reduced) {
        const raf = requestAnimationFrame(() => requestAnimationFrame(() => setVisivel(true)))
        return () => cancelAnimationFrame(raf)
      }
      setVisivel(true)
    } else {
      fechandoRef.current = false
      setFechando(false)
      setVisivel(false)
    }
  }, [aberto, reduced])

  // Travar rolagem da página + foco preso + devolver foco ao fechar
  useEffect(() => {
    if (!aberto) return
    focoAnterior.current = document.activeElement
    const painel = painelRef.current
    const ativo = document.activeElement as HTMLElement | null
    if (painel && ativo && !painel.contains(ativo)) {
      const primeiro = painel.querySelector<HTMLElement>(
        'input, select, textarea, button, a[href], [tabindex]:not([tabindex="-1"])'
      )
      ;(primeiro ?? painel).focus()
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        requestClose()
        return
      }
      if (e.key !== 'Tab' || !painel) return
      const focaveis = Array.from(
        painel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null)
      if (focaveis.length === 0) {
        e.preventDefault()
        return
      }
      const primeiro = focaveis[0]
      const ultimo = focaveis[focaveis.length - 1]
      const atual = document.activeElement
      if (e.shiftKey && (atual === primeiro || atual === painel)) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && atual === ultimo) {
        e.preventDefault()
        primeiro.focus()
      } else if (!painel.contains(atual)) {
        e.preventDefault()
        primeiro.focus()
      }
    }
    document.addEventListener('keydown', onKey, true)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prevOverflow
      const anterior = focoAnterior.current as HTMLElement | null
      anterior?.focus?.()
    }
  }, [aberto, requestClose])

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])

  // Arraste para fechar (na área do cabo/título)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if ((e.target as HTMLElement).closest('button, a, input, select, textarea')) return
    drag.current = { y: e.clientY, t: Date.now(), dy: 0, vel: 0 }
    e.currentTarget.setPointerCapture(e.pointerId)
    setArrastando(true)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    const novo = Math.max(0, e.clientY - d.y)
    const agora = Date.now()
    const dt = Math.max(1, agora - d.t)
    d.vel = (novo - d.dy) / dt
    d.dy = novo
    d.t = agora
    setDy(novo)
  }
  const onPointerUp = () => {
    const d = drag.current
    drag.current = null
    setArrastando(false)
    if (!d) return
    if (d.dy > 90 || d.vel > 0.45) requestClose()
    else setDy(0)
  }

  if (!aberto && !fechando) return null

  const painelAnim = fechando
    ? reduced
      ? { opacity: 0, transition: 'opacity 140ms ease-in' }
      : 'animate-bs-out'
    : reduced
      ? { opacity: visivel ? 1 : 0, transition: 'opacity 150ms ease-out' }
      : 'animate-bs-in'

  return (
    <div
      className="fixed inset-0 z-[60]"
      role="dialog"
      aria-modal="true"
      aria-label={titulo || 'Folha inferior'}
      style={vv ? { top: vv.top, height: vv.height } : undefined}
    >
      <div
        className={cn('absolute inset-0 bg-black/50', !reduced && 'animate-fade-in')}
        onClick={requestClose}
        aria-hidden="true"
      />
      <div
        className="absolute bottom-0 left-1/2 w-full max-w-[480px]"
        style={{ transform: `translateX(-50%) translateY(${dy}px)`, transition: arrastando ? 'none' : 'transform 200ms cubic-bezier(0.3,1.2,0.4,1)' }}
      >
        <div
          ref={painelRef}
          tabIndex={-1}
          className={cn(
            'flex max-h-[85dvh] flex-col overflow-hidden rounded-t-[28px] border-t border-white/60',
            'bg-white/95 shadow-[0_-12px_48px_rgba(11,42,74,0.18)] backdrop-blur-2xl',
            'dark:border-white/10 dark:bg-midnight-900/95 dark:shadow-[0_-12px_48px_rgba(0,0,0,0.5)]',
            typeof painelAnim === 'string' && painelAnim
          )}
          style={{
            maxHeight: maxAltura,
            ...(typeof painelAnim === 'object' ? painelAnim : {}),
          }}
        >
          {/* Cabo + título: área de arraste */}
          <div
            className="shrink-0 cursor-grab touch-none select-none px-5 pb-1 pt-3 active:cursor-grabbing"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className="mx-auto h-1 w-10 rounded-full bg-slate-300 dark:bg-white/25" aria-hidden="true" />
            <div className="mt-2 flex items-center justify-between gap-3">
              {titulo ? (
                <h2 className="min-w-0 flex-1 truncate text-base font-bold text-ink dark:text-white">
                  {titulo}
                </h2>
              ) : (
                <span className="flex-1" aria-hidden="true" />
              )}
                <button
                  type="button"
                  onClick={requestClose}
                  aria-label="Fechar"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:hover:bg-white/10"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
                    <path d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
          </div>

          <div
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5"
            style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
