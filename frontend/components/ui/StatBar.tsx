import { cn } from '@/lib/utils'

interface StatBarProps {
  /** Valor do mandante (número ou string, ex.: "55%") */
  casa: number | string
  /** Valor do visitante */
  fora: number | string
  /** Rótulo central (ex.: "Posse de bola") */
  label?: string
  /** Chave para ordenação/cores customizadas */
  chave?: string
  className?: string
}

function toNumber(v: number | string): number {
  if (typeof v === 'number') return v
  const n = parseFloat(String(v).replace('%', '').replace(',', '.'))
  return isNaN(n) ? 0 : n
}

/** Barra comparativa de estatística (estilo Sofascore) */
export function StatBar({ casa, fora, label, chave, className }: StatBarProps) {
  const casaNum = toNumber(casa)
  const foraNum = toNumber(fora)
  const total = casaNum + foraNum
  const pctCasa = total > 0 ? Math.round((casaNum / total) * 100) : 50

  return (
    <div className={cn('space-y-1.5', className)} data-chave={chave}>
      {label && (
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-gray-800 dark:text-gray-200">{casa}</span>
          <span className="font-medium text-gray-500 dark:text-slate-400">{label}</span>
          <span className="font-semibold text-gray-800 dark:text-gray-200">{fora}</span>
        </div>
      )}
      <div className="flex h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-midnight-800">
        <div
          className="bg-primary-600 transition-all duration-500"
          style={{ width: `${pctCasa}%` }}
        />
      </div>
    </div>
  )
}
