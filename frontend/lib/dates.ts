// ============================================
// Helpers de data no fuso America/Sao_Paulo.
// Uso: exibição e countdown consistentes no
// celular independente do fuso do aparelho.
// ============================================

const TZ = 'America/Sao_Paulo'

/** Data de hoje (YYYY-MM-DD) no fuso de São Paulo */
export function hojeSP(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
}

/** Soma n dias a uma data YYYY-MM-DD (base SP) e devolve YYYY-MM-DD */
export function somarDiasSP(base: string, dias: number): string {
  const [a, m, d] = base.split('-').map(Number)
  const dt = new Date(Date.UTC(a, m - 1, d + dias))
  return dt.toISOString().split('T')[0]
}

/** Formata ISO para "dd/mm hh:mm" em SP */
export function formatarDataHoraSP(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TZ, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(d)
}

/** Formata ISO para "sex, 20/12" em SP */
export function formatarDataCurtaSP(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: TZ, weekday: 'short', day: '2-digit', month: '2-digit',
  }).format(d)
}

/** Contagem regressiva: "em 2h 15min", "em 45min", "agora" */
export function formatarContagem(alvoIso: string, agora = new Date()): string {
  const alvo = new Date(alvoIso).getTime()
  if (isNaN(alvo)) return ''
  const diff = alvo - agora.getTime()
  if (diff <= 0) return 'agora'
  const min = Math.floor(diff / 60000)
  if (min < 60) return `em ${min}min`
  const h = Math.floor(min / 60)
  const resto = min % 60
  if (h < 24) return resto > 0 ? `em ${h}h ${resto}min` : `em ${h}h`
  const dias = Math.floor(h / 24)
  return `em ${dias}d ${h % 24}h`
}
