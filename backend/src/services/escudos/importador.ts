// ============================================
// ScoreVision - Importador de ligas e escudos
// Pipeline: ligas.config.json → API-Football /
// Wikimedia → assets/escudos locais → fallback.
// Gera manifest.json no frontend + tabela `escudos`
// no Postgres + relatório de importação.
// ============================================

import { createHash } from 'crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'fs'
import { join, resolve } from 'path'
import { getTeams } from '../footballApi'
import { buscarSvgWikimedia } from './wikimedia'
import type { EscudoRegistro, ManifestoEscudos, TimeParaImportar } from './tipos'
import { execute, closePool } from '../../db/connection'

const RAIZ = resolve(__dirname, '../../../..') // ScoreVision/
const DIR_FRONT_ESCUDOS = join(RAIZ, 'frontend/public/escudos')
const DIR_MANIFEST = join(DIR_FRONT_ESCUDOS, 'manifest.json')
const DIR_ASSETS_USUARIO = join(RAIZ, 'assets/escudos')
const CONFIG_PATH = join(RAIZ, 'backend/config/ligas.config.json')
const CONCORRENCIA = 3
const TIMEOUT_DOWNLOAD_MS = 20000
const MAX_PNG_BYTES = 2 * 1024 * 1024

interface LigaConfig {
  slug: string
  nome: string
  nomeCurto?: string
  pais: string
  tipo: string
  divisao: number
  prioridade: number
  ativa: boolean
  apiId: number | null
  temporada: number | null
}

interface Relatorio {
  inicio: string
  fim?: string
  ligasProcessadas: number
  timesVistos: number
  importados: number
  atualizados: number
  ignorados: number
  erros: string[]
  semEscudo: string[]
  porFormato: { svg: number; png: number; fallback: number }
  porFonte: Record<string, number>
}

const relatorio: Relatorio = {
  inicio: new Date().toISOString(),
  ligasProcessadas: 0,
  timesVistos: 0,
  importados: 0,
  atualizados: 0,
  ignorados: 0,
  erros: [],
  semEscudo: [],
  porFormato: { svg: 0, png: 0, fallback: 0 },
  porFonte: {},
}

function sha256(buf: Buffer | string): string {
  return createHash('sha256').update(buf).digest('hex').slice(0, 16)
}

/** Slug estável: minúsculas, sem acento, sem caracteres especiais */
export function slugify(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function carregarManifesto(): ManifestoEscudos {
  try {
    if (existsSync(DIR_MANIFEST)) return JSON.parse(readFileSync(DIR_MANIFEST, 'utf8'))
  } catch { /* manifesto corrompido → recomeça */ }
  return { versao: 1, geradoEm: '', ligas: {}, escudos: {} }
}

function salvarManifesto(m: ManifestoEscudos) {
  mkdirSync(DIR_FRONT_ESCUDOS, { recursive: true })
  m.geradoEm = new Date().toISOString()
  writeFileSync(DIR_MANIFEST, JSON.stringify(m, null, 2))
}

/** Resolve apiId da liga: config → busca por nome na API */
async function resolverApiId(liga: LigaConfig): Promise<number | null> {
  if (liga.apiId) return liga.apiId
  try {
    const base = process.env.FOOTBALL_API_BASE_URL || 'https://v3.football.api-sports.io'
    const key = process.env.FOOTBALL_API_KEY
    if (!key) return null
    const res = await fetch(`${base}/leagues?search=${encodeURIComponent(liga.nome)}`, {
      headers: { 'x-apisports-key': key },
      signal: AbortSignal.timeout(10000),
    })
    if (!res.ok) return null
    const dados = (await res.json()) as { response?: Array<{ league: { id: number; name: string }; country: { name: string } }> }
    const alvo = liga.nome.toLowerCase()
    const match = (dados.response ?? []).find((r) =>
      r.league.name.toLowerCase().includes(alvo.split(' ')[0]) ||
      alvo.includes(r.league.name.toLowerCase().split(' ')[0])
    )
    if (match) {
      console.log(`  ↳ "${liga.nome}" resolvida como apiId=${match.league.id} ("${match.league.name}")`)
      return match.league.id
    }
  } catch { /* segue sem apiId */ }
  return null
}

/** Temporada atual: ano corrente; se a API não tiver, tenta ano anterior */
async function temporadaAtual(apiId: number): Promise<number> {
  const ano = new Date().getFullYear()
  try {
    const times = await getTeams(apiId, ano)
    if (times?.response?.length) return ano
  } catch { /* tenta ano anterior */ }
  return ano - 1
}

/** Gera slug único; homônimos recebem sufixo da cidade ou da liga */
function slugUnico(base: string, usado: Set<string>, sufixo?: string): string {
  let slug = base || 'time'
  if (usado.has(slug)) slug = `${base}-${slugify(sufixo ?? '')}`.replace(/-+$/g, '')
  let i = 2
  while (usado.has(slug)) slug = `${base}-${i++}`
  usado.add(slug)
  return slug
}

/** Fetch com timeout */
async function baixar(url: string): Promise<{ buf: Buffer; contentType: string } | null> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'ScoreVision/1.0 escudos-import' },
      signal: AbortSignal.timeout(TIMEOUT_DOWNLOAD_MS),
      redirect: 'follow',
    })
    if (!res.ok) return null
    const ab = await res.arrayBuffer()
    const buf = Buffer.from(ab)
    if (buf.length > MAX_PNG_BYTES) return null
    return { buf, contentType: res.headers.get('content-type') || '' }
  } catch {
    return null
  }
}

/** Fila simples com concorrência limitada */
async function comLimite<T>(itens: T[], concorrencia: number, fn: (item: T) => Promise<void>) {
  let idx = 0
  await Promise.all(
    Array.from({ length: concorrencia }, async () => {
      while (idx < itens.length) {
        const item = itens[idx++]
        await fn(item)
      }
    })
  )
}

/** Detecta arquivo local do usuário em assets/escudos/ */
function arquivoLocal(slug: string): { caminho: string; ext: string } | null {
  if (!existsSync(DIR_ASSETS_USUARIO)) return null
  for (const ext of ['svg', 'png', 'webp']) {
    const p = join(DIR_ASSETS_USUARIO, `${slug}.${ext}`)
    if (existsSync(p)) return { caminho: p, ext }
  }
  return null
}

/**
 * Processa um time: tenta fontes em ordem e grava o arquivo.
 * Retorna o registro (ou null quando --so-novos e já existe).
 */
async function processarTime(
  time: TimeParaImportar,
  ligaSlug: string,
  pais: string,
  manifesto: ManifestoEscudos,
  usados: Set<string>,
  opcoes: { soNovos: boolean; forcar: boolean; pularWikimedia: boolean }
): Promise<EscudoRegistro | null> {
  const baseSlug = slugify(time.nome)
  const cidadeSufixo = time.cidade ?? ligaSlug
  const slug = slugUnico(baseSlug, usados, cidadeSufixo)

  const existente = manifesto.escudos[slug]
  if (existente && opcoes.soNovos && !opcoes.forcar) {
    relatorio.ignorados++
    return existente
  }

  const agora = new Date().toISOString()
  const registro: EscudoRegistro = {
    slug,
    nome: time.nome,
    sigla: time.sigla,
    aliases: time.aliases ?? [],
    ligaSlug,
    pais,
    cidade: time.cidade,
    formato: 'fallback',
    fonte: 'fallback',
    atualizadoEm: agora,
  }

  // 1) Arquivo local do usuário (override explícito)
  const local = arquivoLocal(slug)
  if (local) {
    const dest = `${slug}.${local.ext}`
    copyFileSync(local.caminho, join(DIR_FRONT_ESCUDOS, dest))
    const buf = readFileSync(local.caminho)
    registro.formato = local.ext === 'svg' ? 'svg' : 'png'
    registro.fonte = 'local'
    registro.caminho = `/escudos/${dest}`
    registro.hash = sha256(buf)
    registro.licenca = 'fornecido pelo projeto'
    manifesto.escudos[slug] = registro
    return registro
  }

  // 2) SVG do Wikimedia (licença livre verificada)
  if (!opcoes.pularWikimedia) try {
    const wm = await buscarSvgWikimedia(time.nome, pais)
    if (wm.svg) {
      const dest = `${slug}.svg`
      writeFileSync(join(DIR_FRONT_ESCUDOS, dest), wm.svg)
      registro.formato = 'svg'
      registro.fonte = 'wikimedia'
      registro.caminho = `/escudos/${dest}`
      registro.hash = sha256(wm.svg)
      registro.licenca = wm.licenca ?? 'licença livre (verificada)'
      registro.autor = wm.autor ?? undefined
      registro.svgLivre = true
      registro.urlOriginal = `https://commons.wikimedia.org (Wikidata: ${time.nome})`
      manifesto.escudos[slug] = registro
      return registro
    }
  } catch { /* wikimedia falhou → tenta API */ }

  // 3) Logo PNG da API de futebol
  if (time.logoUrl) {
    const dl = await baixar(time.logoUrl)
    if (dl && /image\/(png|jpeg|webp)/i.test(dl.contentType + time.logoUrl)) {
      const ext = /\.webp/i.test(time.logoUrl) ? 'webp' : 'png'
      const dest = `${slug}.${ext}`
      writeFileSync(join(DIR_FRONT_ESCUDOS, dest), dl.buf)
      registro.formato = 'png'
      registro.fonte = 'api-sports'
      registro.caminho = `/escudos/${dest}`
      registro.hash = sha256(dl.buf)
      registro.licenca = 'API-Football — uso identificativo'
      registro.urlOriginal = time.logoUrl
      manifesto.escudos[slug] = registro
      return registro
    }
  }

  // 4) Fallback: sem arquivo — front gera círculo com sigla
  manifesto.escudos[slug] = registro
  relatorio.semEscudo.push(`${time.nome} (${ligaSlug})`)
  return registro
}

/** Garante tabela de metadados no Postgres (se o banco estiver disponível) */
async function garantirTabela() {
  try {
    await execute(`
      CREATE TABLE IF NOT EXISTS escudos (
        slug TEXT PRIMARY KEY,
        nome TEXT NOT NULL,
        sigla TEXT,
        liga_slug TEXT,
        pais TEXT,
        formato TEXT NOT NULL,
        fonte TEXT NOT NULL,
        caminho TEXT,
        licenca TEXT,
        autor TEXT,
        url_original TEXT,
        hash TEXT,
        atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
      )
    `)
    await execute(`CREATE INDEX IF NOT EXISTS idx_escudos_liga ON escudos(liga_slug)`)
    await execute(`CREATE INDEX IF NOT EXISTS idx_escudos_hash ON escudos(hash)`)
  } catch (e) {
    console.warn('⚠ Banco indisponível — persistindo apenas manifest.json:', (e as Error).message)
  }
}

async function persistirNoBanco(registros: EscudoRegistro[]) {
  try {
    for (const r of registros) {
      await execute(
        `INSERT INTO escudos (slug, nome, sigla, liga_slug, pais, formato, fonte, caminho, licenca, autor, url_original, hash, atualizado_em)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (slug) DO UPDATE SET
           nome=EXCLUDED.nome, sigla=EXCLUDED.sigla, liga_slug=EXCLUDED.liga_slug,
           pais=EXCLUDED.pais, formato=EXCLUDED.formato, fonte=EXCLUDED.fonte,
           caminho=EXCLUDED.caminho, licenca=EXCLUDED.licenca, autor=EXCLUDED.autor,
           url_original=EXCLUDED.url_original, hash=EXCLUDED.hash, atualizado_em=EXCLUDED.atualizado_em`,
        [r.slug, r.nome, r.sigla ?? null, r.ligaSlug ?? null, r.pais ?? null,
         r.formato, r.fonte, r.caminho ?? null, r.licenca ?? null, r.autor ?? null,
         r.urlOriginal ?? null, r.hash ?? null, r.atualizadoEm]
      )
    }
  } catch { /* banco opcional */ }
}

/** Lê aliases opcionais de backend/config/aliases.json */
function carregarAliases(): Record<string, string[]> {
  const p = join(RAIZ, 'backend/config/aliases.json')
  try {
    if (existsSync(p)) return JSON.parse(readFileSync(p, 'utf8'))
  } catch { /* noop */ }
  return {}
}

export interface OpcoesImportacao {
  ligas?: string[]      // filtra por slug (repetível)
  soNovos: boolean
  forcar: boolean
  pularWikimedia: boolean
}

/** Ponto de entrada principal */
export async function importarLigasEEscudos(opcoes: OpcoesImportacao) {
  mkdirSync(DIR_FRONT_ESCUDOS, { recursive: true })
  const manifesto = carregarManifesto()
  manifesto.ligas = {}
  const config = JSON.parse(readFileSync(CONFIG_PATH, 'utf8')) as { ligas: LigaConfig[] }
  const aliasesGlobais = carregarAliases()
  const usados = new Set<string>(Object.keys(manifesto.escudos))

  // --tudo: processa todas as ligas ativas; sem flag, só as filtradas
  let ligas = config.ligas.filter((l) => l.ativa)
  if (opcoes.ligas?.length) {
    ligas = ligas.filter((l) => opcoes.ligas!.includes(l.slug))
    if (!ligas.length) {
      console.error('Nenhuma liga ativa corresponde aos slugs informados:', opcoes.ligas.join(', '))
      process.exit(1)
    }
  }

  await garantirTabela()
  console.log(`📋 ${ligas.length} ligas ativas para processar\n`)

  const registrosProcessados: EscudoRegistro[] = []

  for (const liga of ligas.sort((a, b) => a.prioridade - b.prioridade || a.divisao - b.divisao)) {
    manifesto.ligas[liga.slug] = { nome: liga.nome, ativa: liga.ativa }
    const apiId = await resolverApiId(liga)
    if (!apiId) {
      console.log(`⏭  ${liga.nome}: sem apiId — pulando`)
      relatorio.erros.push(`${liga.slug}: apiId não resolvido`)
      continue
    }

    const temporada = liga.temporada ?? (await temporadaAtual(apiId))
    console.log(`🏆 ${liga.nome} (apiId=${apiId}, temporada=${temporada})`)

    let times: any[] = []
    try {
      const res = await getTeams(apiId, temporada)
      times = res?.response ?? []
    } catch (e) {
      relatorio.erros.push(`${liga.slug}: falha ao buscar times — ${(e as Error).message}`)
      console.log(`   ⚠ ${(e as Error).message}`)
      continue
    }
    if (!times.length) {
      console.log('   ⚠ nenhum time retornado')
      continue
    }

    relatorio.ligasProcessadas++
    const paraImportar: TimeParaImportar[] = times.map((t: any) => ({
      idExterno: t.team?.id,
      nome: t.team?.name ?? 'Desconhecido',
      sigla: t.team?.code ?? undefined,
      logoUrl: t.team?.logo ?? t.team?.logos?.[0]?.url ?? undefined,
      cidade: t.team?.venue?.city ?? undefined,
      pais: liga.pais,
      aliases: aliasesGlobais[slugify(t.team?.name ?? '')] ?? undefined,
    })).filter((t) => t.idExterno)

    relatorio.timesVistos += paraImportar.length

    await comLimite(paraImportar, CONCORRENCIA, async (time) => {
      try {
        const reg = await processarTime(time, liga.slug, liga.pais, manifesto, usados, opcoes)
        if (reg) registrosProcessados.push(reg)
      } catch (e) {
        relatorio.erros.push(`${time.nome}: ${(e as Error).message}`)
      }
    })
  }

  // Contadores finais
  for (const r of Object.values(manifesto.escudos)) {
    relatorio.porFormato[r.formato]++
    relatorio.porFonte[r.fonte] = (relatorio.porFonte[r.fonte] ?? 0) + 1
    if (r.fonte !== 'fallback' && r.caminho) relatorio.importados++
  }

  salvarManifesto(manifesto)
  await persistirNoBanco(registrosProcessados)

  relatorio.fim = new Date().toISOString()
  const dirRel = join(RAIZ, 'backend/reports')
  mkdirSync(dirRel, { recursive: true })
  const arqRel = join(dirRel, `importacao-${Date.now()}.json`)
  writeFileSync(arqRel, JSON.stringify(relatorio, null, 2))

  console.log('\n========== RELATÓRIO ==========')
  console.log(`Ligas processadas : ${relatorio.ligasProcessadas}`)
  console.log(`Times vistos      : ${relatorio.timesVistos}`)
  console.log(`Com arquivo       : ${relatorio.importados}`)
  console.log(`  SVG             : ${relatorio.porFormato.svg}`)
  console.log(`  PNG             : ${relatorio.porFormato.png}`)
  console.log(`  Fallback        : ${relatorio.porFormato.fallback}`)
  console.log(`Ignorados (--so-novos): ${relatorio.ignorados}`)
  console.log(`Erros             : ${relatorio.erros.length}`)
  if (relatorio.semEscudo.length) {
    console.log(`Sem escudo (${relatorio.semEscudo.length}):`)
    relatorio.semEscudo.slice(0, 20).forEach((s) => console.log(`  - ${s}`))
    if (relatorio.semEscudo.length > 20) console.log(`  ... e mais ${relatorio.semEscudo.length - 20}`)
  }
  console.log(`Relatório salvo em: ${arqRel}`)

  await closePool().catch(() => {})
  return relatorio
}
