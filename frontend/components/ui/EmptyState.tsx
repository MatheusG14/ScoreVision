import { cn } from '@/lib/utils'

interface EmptyStateProps {
  title?: string
  description?: string
  /** Ação opcional (ex.: botão "Limpar filtros") */
  action?: React.ReactNode
  icon?: React.ReactNode
  className?: string
}

/** Estado vazio padronizado */
export function EmptyState({
  title = 'Nada por aqui',
  description = 'Não encontramos conteúdo para exibir.',
  action,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 px-6 py-12 text-center dark:border-white/10 dark:bg-midnight-850/50',
        className
      )}
    >
      {icon && <div className="mb-3 text-gray-400 dark:text-slate-400">{icon}</div>}
      <p className="text-sm font-semibold text-gray-900 dark:text-white">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-slate-400">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

interface ErrorStateProps {
  message?: string
  onRetry?: () => void
  className?: string
}

/** Estado de erro com botão "Tentar novamente" */
export function ErrorState({
  message = 'Não foi possível carregar os dados.',
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 px-6 py-12 text-center dark:border-red-900/50 dark:bg-red-950/20',
        className
      )}
    >
      <p className="text-sm font-semibold text-red-700 dark:text-red-400">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
        >
          Tentar novamente
        </button>
      )}
    </div>
  )
}
