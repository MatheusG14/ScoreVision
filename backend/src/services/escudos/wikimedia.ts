// Busca escudos SVG no Wikimedia Commons via Wikidata.
// SÓ aceita arquivos com licença livre verificada (CC0, PD, CC-BY,
// CC-BY-SA). Retorna null quando não há SVG adequado — nunca
// baixa imagem de fonte sem licença clara.

const WIKIDATA_API = 'https://www.wikidata.org/w/api.php'
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php'
const UA = 'ScoreVision/1.0 (catalogo de escudos; contato via repositorio)'

const LICENCAS_LIVRES = [
  'public domain',
  'cc0',
  'cc-by',
  'cc by',
  'cc-by-sa',
  'cc by-sa',
  'gfdl',
]

interface Candidato {
  svg: string | null
  licenca: string | null
  autor: string | null
}

/** Normaliza texto para comparação (minúsculas, sem acento) */
function norm(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

/** Extrai licença/autor dos metadados do Commons */
function extrairLicenca(info: any): { licenca: string | null; autor: string | null; url: string } {
  const meta = info?.imageinfo?.[0]?.extmetadata ?? {}
  const licenca = meta.LicenseShortName?.value || meta.License?.value || null
  const autor = meta.Artist?.value?.replace(/<[^>]+>/g, '') || null
  const descricao = meta.ImageDescription?.value || ''
  // Licença pode estar embutida na descrição quando o campo falta
  const licencaFinal = licenca || (LICENCAS_LIVRES.some((l) => norm(descricao).includes(l)) ? 'ver descrição' : null)
  return { licenca: licencaFinal, autor, url: info?.imageinfo?.[0]?.descriptionurl || '' }
}

function licencaLivre(licenca: string | null, descricao = ''): boolean {
  if (!licenca) return false
  const l = norm(licenca)
  return LICENCAS_LIVRES.some((padrao) => l.includes(padrao)) || LICENCAS_LIVRES.some((p) => norm(descricao).includes(p))
}

/**
 * Sanitiza SVG removendo scripts, handlers e conteúdo externo.
 * Retorna o SVG seguro ou null se nada útil sobrar.
 */
export function sanitizarSvg(svg: string): string | null {
  let s = svg
  // Remove <script>, <foreignObject>, handlers on*=
  s = s.replace(/<script[\s\S]*?<\/script>/gi, '')
  s = s.replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
  s = s.replace(/\son\w+\s*=\s*"[^"]*"/gi, '')
  s = s.replace(/\son\w+\s*=\s*'[^']*'/gi, '')
  s = s.replace(/(href|xlink:href)\s*=\s*"\s*javascript:[^"]*"/gi, '')
  s = s.replace(/(href|xlink:href)\s*=\s*'\s*javascript:[^']*'/gi, '')
  // Remove DOCTYPE/ENTITY (prevenção XXE)
  s = s.replace(/<!DOCTYPE[\s\S]*?>/gi, '')
  s = s.replace(/<!ENTITY[\s\S]*?>/gi, '')
  if (!s.includes('<svg')) return null
  return s.slice(0, 512 * 1024) // teto de 512KB
}

/**
 * Busca um SVG de escudo para o clube no Wikidata.
 * Estratégia: wbsearchentities pelo nome → item → claims P154 (logo)
 * → imageinfo no Commons com extmetadata → checa licença.
 */
export async function buscarSvgWikimedia(nomeClube: string, pais?: string): Promise<Candidato> {
  try {
    // 1. Busca entidade no Wikidata
    const termo = pais ? `${nomeClube} (${pais}) football club` : `${nomeClube} football club`
    const wb = await fetch(
      `${WIKIDATA_API}?action=wbsearchentities&search=${encodeURIComponent(termo)}&language=pt&format=json&limit=3`,
      { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) }
    )
    if (!wb.ok) return { svg: null, licenca: null, autor: null }
    const entidades = (await wb.json()) as { search?: Array<{ id: string }> }
    const qid = entidades.search?.[0]?.id
    if (!qid) return { svg: null, licenca: null, autor: null }

    // 2. P154 = logo no Wikidata
    const claims = await fetch(
      `${WIKIDATA_API}?action=wbgetclaims&entity=${qid}&property=P154&format=json`,
      { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) }
    )
    if (!claims.ok) return { svg: null, licenca: null, autor: null }
    const dados = (await claims.json()) as { claims?: { P154?: Array<{ mainsnak?: { datavalue?: { value?: string } } }> } }
    const arquivo = dados.claims?.P154?.[0]?.mainsnak?.datavalue?.value
    if (!arquivo || !/\.svg$/i.test(arquivo)) return { svg: null, licenca: null, autor: null }

    // 3. Metadados + licença no Commons
    const commons = await fetch(
      `${COMMONS_API}?action=query&titles=${encodeURIComponent(`File:${arquivo}`)}&prop=imageinfo&iiprop=url|extmetadata&format=json`,
      { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(8000) }
    )
    if (!commons.ok) return { svg: null, licenca: null, autor: null }
    const cj = (await commons.json()) as { query?: { pages?: Record<string, any> } }
    const pagina = Object.values(cj.query?.pages ?? {})[0]
    const info = extrairLicenca(pagina)

    // 4. Só baixa se a licença for livre
    if (!licencaLivre(info.licenca)) return { svg: null, licenca: info.licenca, autor: info.autor }

    const svgUrl = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(arquivo)}?width=512`
    const dl = await fetch(svgUrl, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) })
    if (!dl.ok) return { svg: null, licenca: info.licenca, autor: info.autor }
    const conteudo = await dl.text()
    const svg = sanitizarSvg(conteudo)
    if (!svg) return { svg: null, licenca: info.licenca, autor: info.autor }

    return { svg, licenca: info.licenca, autor: info.autor }
  } catch {
    return { svg: null, licenca: null, autor: null }
  }
}
