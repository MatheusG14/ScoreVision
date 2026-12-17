import { cn, getStatusLabel } from '@/lib/utils'

export type StatusTipo =
  | 'AO_VIVO'
  | 'INTERVALO'
  | 'PRORROGACAO'
  | 'PENALTIS'
  | 'FINALIZADO'
  | 'AGENDADO'
  | 'ADIADO'
  | 'CANCELADO'
  | 'WO'
  | 'OUTRO'

const STATUS_CONFIG: Record<StatusTipo, { label: string; classes: string; pulsante?: boolean }> = {
  AO_VIVO: {
    label: 'AO VIVO',
    classes: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400',
    pulsante: true,
  },
  INTERVALO: {
    label: 'INTERVALO',
    classes: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400',
  },
  PRORROGACAO: {
    label: 'PRORROGAÇÃO',
    classes: 'bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-400',
    pulsante: true,
  },
  PENALTIS: {
    label: 'PÊNALTIS',
    classes: 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-400',
    pulsante: true,
  },
  FINALIZADO: {
    label: 'FINALIZADO',
    classes: 'bg-gray-100 text-gray-600 dark:bg-midnight-800 dark:text-slate-400',
  },
  AGENDADO: {
    label: 'AGENDADO',
    classes: 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400',
  },
  ADIADO: {
    label: 'ADIADO',
    classes: 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400',
  },
  CANCELADO: {
    label: 'CANCELADO',
    classes: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400',
  },
  WO: {
    label: 'WO',
    classes: 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-400',
  },
  OUTRO: {
    label: 'OUTRO',
    classes: 'bg-gray-100 text-gray-600 dark:bg-midnight-800 dark:text-slate-400',
  },
}

interface BadgeProps {
  status: StatusTipo | string
  /** Minuto atual para badges ao vivo (ex.: "67'") */
  minuto?: number | string | null
  className?: string
}

/** Badge de status do jogo — AO VIVO pulsante, FT, ADIADO etc. */
export function Badge({ status, minuto, className }: BadgeProps) {
  const cfg = STATUS_CONFIG[status as StatusTipo] ?? {
    label: getStatusLabel(status) || status,
    classes: STATUS_CONFIG.OUTRO.classes,
  }

  const mostrarMinuto =
    cfg.pulsante && minuto !== undefined && minuto !== null && String(minuto) !== ''

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
        cfg.classes,
        className
      )}
    >
      {cfg.pulsante && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
        </span>
      )}
      {cfg.label}
      {mostrarMinuto && <span className="font-mono">{minuto}'</span>}
    </span>
  )
}
