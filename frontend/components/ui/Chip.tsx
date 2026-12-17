'use client'

import { cn } from '@/lib/utils'

interface ChipProps {
  children: React.ReactNode
  active?: boolean
  onClick?: () => void
  /** Ex.: "live" para destaque vermelho pulsante */
  variant?: 'default' | 'live'
  className?: string
}

/** Chip de filtro — usado nos filtros de Partidas e seletores */
export function Chip({ children, active, onClick, variant = 'default', className }: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-200',
        active
          ? variant === 'live'
            ? 'border-signal bg-signal text-white'
            : 'border-primary-500 bg-primary-500 text-white'
          : 'border-slate-300 bg-white text-slate-700 hover:border-slate-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:border-white/20 dark:hover:bg-white/[0.08]',
        className
      )}
    >
      {variant === 'live' && active && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-white" />
        </span>
      )}
      {children}
    </button>
  )
}
