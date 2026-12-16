// ============================================
// Mapa de status do jogo → categoria de filtro,
// variação (para tabela) e helpers de exibição.
// Funciona tanto para o modelo Match (banco) quanto
// JogoNormalizado (provider).
// ============================================

export type CategoriaStatus = 'ao_vivo' | 'finalizado' | 'agendado' | 'outro'

/** Status "cru" (Match.status do banco: NS, LIVE, HT, FT...) → categoria */
export function categoriaStatus(status?: string | null): CategoriaStatus {
  switch (status) {
    case 'LIVE':
    case 'HT':
    case 'AO_VIVO':
    case 'INTERVALO':
    case 'PRORROGACAO':
    case 'PENALTIS':
      return 'ao_vivo'
    case 'FT':
    case 'AET':
    case 'PEN':
    case 'FINALIZADO':
      return 'finalizado'
    case 'NS':
    case 'PENDING':
    case 'AGENDADO':
      return 'agendado'
    default:
      return 'outro'
  }
}

export function isAoVivo(status?: string | null): boolean {
  return categoriaStatus(status) === 'ao_vivo'
}

export function isFinalizado(status?: string | null): boolean {
  return categoriaStatus(status) === 'finalizado'
}

/** Formata minuto incluindo acréscimo (ex.: 45+2) */
export function formatMinuto(minuto?: number | null, extra?: number | null): string {
  if (minuto == null) return ''
  if (extra && extra > 0) return `${minuto}+${extra}'`
  return `${minuto}'`
}

/** Placar formatado para pênaltis: "1 (4) x (5) 1" */
export function formatPlacarComPenaltis(
  casa: number | null,
  fora: number | null,
  penCasa?: number | null,
  penFora?: number | null
): string {
  const base = `${casa ?? '-'} x ${fora ?? '-'}`
  if (penCasa != null && penFora != null) {
    return `${base} (${penCasa}) x (${penFora})`
  }
  return base
}
