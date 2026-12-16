// ============================================
// ScoreVision - Catálogo de escudos importados
// Lê frontend/public/escudos/manifest.json
// (gerado por `npm run importar:escudos` no backend).
// ============================================

export interface EscudoInfo {
  slug: string
  nome: string
  sigla?: string
  aliases?: string[]
  ligaSlug?: string
  pais?: string
  formato: 'svg' | 'png' | 'fallback'
  fonte: 'local' | 'api-sports' | 'wikimedia' | 'fallback'
  caminho?: string
  licenca?: string
  autor?: string
  /** fundo claro automático p/ escudos escuros no tema dark */
  fundoClaro?: boolean
}

export interface ManifestoEscudos {
  versao: number
  geradoEm: string
  ligas: Record<string, { nome: string; ativa: boolean }>
  escudos: Record<string, EscudoInfo>
}

let cache: ManifestoEscudos | null = null

/** Carrega o manifesto (uma vez por sessão, com cache em memória) */
export async function carregarManifestoEscudos(): Promise<ManifestoEscudos | null> {
  if (cache) return cache
  try {
    const res = await fetch('/escudos/manifest.json', { cache: 'force-cache' })
    if (!res.ok) return null
    cache = (await res.json()) as ManifestoEscudos
    return cache
  } catch {
    return null
  }
}

/** Lookup direto por slug */
export function getEscudoPorSlug(m: ManifestoEscudos | null, slug: string): EscudoInfo | undefined {
  return m?.escudos[slug.toLowerCase()]
}

/**
 * Resolve o caminho público do escudo para um slug:
 * SVG → PNG → null (fallback com iniciais).
 */
export function caminhoEscudo(m: ManifestoEscudos | null, slug: string): string | null {
  const info = getEscudoPorSlug(m, slug)
  if (!info?.caminho) return null
  return info.caminho
}

/** Todos os escudos de uma liga (útil p/ páginas de time/liga) */
export function escudosDaLiga(m: ManifestoEscudos | null, ligaSlug: string): EscudoInfo[] {
  if (!m) return []
  return Object.values(m.escudos).filter((e) => e.ligaSlug === ligaSlug)
}
