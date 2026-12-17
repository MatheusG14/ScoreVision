'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { useReducedMotion } from '@/lib/useReducedMotion'

type TipoToast = 'info' | 'ok' | 'erro'

interface ToastItem {
  id: number
  msg: string
  tipo: TipoToast
}

interface ToastCtx {
  toast: (msg: string, tipo?: TipoToast) => void
}

const Ctx = createContext<ToastCtx>({ toast: () => {} })

export function useToast() {
  return useContext(Ctx).toast
}

const ICONE: Record<TipoToast, string> = {
  info: 'M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z',
  ok: 'M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  erro: 'M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.008v.008H12v-.008z',
}

function ToastCard({ item, onDone }: { item: ToastItem; onDone: (id: number) => void }) {
  const reduced = useReducedMotion()
  const [saindo, setSaindo] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const sair = useCallback(() => {
    setSaindo(true)
    timer.current = setTimeout(() => onDone(item.id), reduced ? 120 : 160)
  }, [item.id, onDone, reduced])

  // Auto-dismiss após 4s
  useEffect(() => {
    timer.current = setTimeout(sair, 4000)
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [sair])

  return (
    <div
      role="status"
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border px-4 py-3',
        'border-white/60 bg-white/95 text-ink shadow-[0_8px_32px_rgba(11,42,74,0.16)] backdrop-blur-2xl',
        'dark:border-white/10 dark:bg-midnight-900/95 dark:text-white',
        !reduced && (saindo ? 'animate-bs-out' : 'animate-bs-in')
      )}
      style={reduced ? { opacity: saindo ? 0 : 1, transition: 'opacity 140ms ease' } : undefined}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cn(
          'h-5 w-5 shrink-0',
          item.tipo === 'ok' && 'text-emerald-600 dark:text-emerald-400',
          item.tipo === 'erro' && 'text-red-600 dark:text-red-400',
          item.tipo === 'info' && 'text-brand-deep dark:text-primary-300'
        )}
        aria-hidden="true"
      >
        <path d={ICONE[item.tipo]} />
      </svg>
      <p className="min-w-0 flex-1 text-sm font-medium">{item.msg}</p>
      <button
        type="button"
        onClick={sair}
        aria-label="Dispensar aviso"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand dark:hover:bg-white/10"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-4 w-4" aria-hidden="true">
          <path d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  )
}

/** Avisos rápidos que sobem de baixo, acima da barra flutuante. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [itens, setItens] = useState<ToastItem[]>([])
  const proxId = useRef(0)

  const remover = useCallback((id: number) => {
    setItens((lista) => lista.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback((msg: string, tipo: TipoToast = 'info') => {
    const id = ++proxId.current
    setItens((lista) => [...lista.slice(-2), { id, msg, tipo }])
  }, [])

  return (
    <Ctx.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-[80] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col items-center gap-2"
      >
        {itens.map((t) => (
          <ToastCard key={t.id} item={t} onDone={remover} />
        ))}
      </div>
    </Ctx.Provider>
  )
}
