import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date, format: 'short' | 'long' = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date

  if (format === 'short') {
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
    })
  }

  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

export function formatTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatMinute(minute: number): string {
  if (minute === 0) return "0'";
  if (minute === 45) return "45+"
  if (minute === 90) return "90+"
  return `${minute}'`
}

export function getStatusLabel(status: string): string {
  const statusMap: Record<string, string> = {
    'NS': 'Agendado',
    'PENDING': 'Agendado',
    'LIVE': 'Ao Vivo',
    'HT': 'Intervalo',
    'FT': 'Finalizado',
    'AWD': 'Adiado',
    'CANCELLED': 'Cancelado',
    'SUSPENDED': 'Suspenso',
  }
  return statusMap[status] || status
}

export function getStatusColor(status: string): string {
  const colorMap: Record<string, string> = {
    'NS': 'text-slate-500 dark:text-slate-400',
    'PENDING': 'text-slate-500 dark:text-slate-400',
    'LIVE': 'text-signal',
    'HT': 'text-amber-500',
    'FT': 'text-slate-400 dark:text-slate-500',
    'AWD': 'text-red-500',
    'CANCELLED': 'text-red-500',
    'SUSPENDED': 'text-red-500',
  }
  return colorMap[status] || 'text-slate-500 dark:text-slate-400'
}

export function formatPossession(value: number): string {
  return `${value}%`
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('pt-BR').format(value)
}

export function formatXG(value: number): string {
  return value.toFixed(2)
}

export function formatProbability(value: number): string {
  return `${Math.round(value * 100)}%`
}

export function getTodayDate(): string {
  return new Date().toISOString().split('T')[0]
}

export function getYesterdayDate(): string {
  const date = new Date()
  date.setDate(date.getDate() - 1)
  return date.toISOString().split('T')[0]
}

export function getTomorrowDate(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().split('T')[0]
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}
