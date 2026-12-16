// Tipos do pipeline de escudos/logos
export type FormatoEscudo = 'svg' | 'png' | 'fallback'
export type FonteEscudo = 'local' | 'api-sports' | 'wikimedia' | 'fallback'

export interface EscudoRegistro {
  /** slug único e estável (sem acentos) */
  slug: string
  nome: string
  sigla?: string
  /** nomes alternativos para deduplicação entre APIs */
  aliases: string[]
  ligaSlug?: string
  pais?: string
  cidade?: string
  formato: FormatoEscudo
  fonte: FonteEscudo
  /** caminho público no frontend, ex.: /escudos/flamengo.svg */
  caminho?: string
  /** versões geradas para PNG (ex.: ['64','128','256']) */
  versoes?: string[]
  licenca?: string
  autor?: string
  urlOriginal?: string
  /** sha256 do arquivo — detecta mudança de escudo */
  hash?: string
  /** true quando o SVG veio de fonte de licença livre */
  svgLivre?: boolean
  atualizadoEm: string
}

export interface ManifestoEscudos {
  versao: 1
  geradoEm: string
  ligas: Record<string, { nome: string; ativa: boolean }>
  escudos: Record<string, EscudoRegistro>
}

export interface TimeParaImportar {
  idExterno: number
  nome: string
  sigla?: string
  logoUrl?: string
  cidade?: string
  pais?: string
  aliases?: string[]
}
