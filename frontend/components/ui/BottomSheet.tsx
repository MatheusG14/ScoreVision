'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

interface BottomSheetProps {
  aberto: boolean
  onFechar: () => void
  titulo?: string
  children: React.ReactNode
  /** Altura máxima do conteúdo (default 85vh) */
  maxAltura?: string
}

/** Bottom sheet acessível: fecha com Esc, clique no overlay e arraste para baixo */
export function BottomSheet({ aberto, onFechar, titulo, children, maxAltura = '85vh' }: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const startY = useRef(0)

  useEffect(() => {
    if (!aberto) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [aberto, onFechar])

  if (!aberto) return null

  const onTouchStart = (e: React.TouchEvent) => { startY.current = e.touches[0].clientY }
  const onTouchEnd = (e: React.TouchEvent) => {
    if (e.changedTouches[0].clientY - startY.current > 80) onFechar()
  }

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={titulo || 'Folha inferior'}>
      <div className="absolute inset-0 animate-fade-in bg-black/40" onClick={onFechar} />
      <div
        ref={sheetRef}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className={cn(
          'absolute bottom-0 left-1/2 w-full max-w-md -translate-x-1/2',
          'rounded-t-3xl bg-white shadow-2xl dark:bg-midnight-850 animate-sheet-up'
        )}
        style={{ maxHeight: maxAltura, paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-gray-300 dark:bg-midnight-700" aria-hidden="true" />
        {titulo && <h2 className="px-5 pt-3 text-lg font-bold">{titulo}</h2>}
        <div className="overflow-y-auto px-5 pb-6 pt-3">{children}</div>
      </div>
    </div>
  )
}
