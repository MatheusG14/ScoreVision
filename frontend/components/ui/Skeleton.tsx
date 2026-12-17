import { cn } from '@/lib/utils'

interface SkeletonProps {
  className?: string
}

/** Placeholder de carregamento com shimmer sutil */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-lg bg-slate-200 dark:bg-midnight-800',
        className
      )}
    />
  )
}

/** Skeleton de card de jogo (lista de partidas) */
export function MatchCardSkeleton() {
  return (
    <div className="rounded-lg border bg-white p-4 dark:border-white/10 dark:bg-midnight-850">
      <Skeleton className="mb-3 h-3 w-24" />
      <div className="mb-3 flex justify-between">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-20" />
      </div>
      <div className="flex items-center justify-between">
        <div className="flex flex-1 flex-col items-center gap-2">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-3 w-16" />
        </div>
        <Skeleton className="h-7 w-16" />
        <div className="flex flex-1 flex-col items-center gap-2">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
    </div>
  )
}

/** Skeleton de linha de classificação */
export function TableRowSkeleton({ cols = 10 }: { cols?: number }) {
  return (
    <tr className="border-b border-gray-100 dark:border-white/10">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-3 py-2.5">
          <Skeleton className="mx-auto h-4 w-8" />
        </td>
      ))}
    </tr>
  )
}
