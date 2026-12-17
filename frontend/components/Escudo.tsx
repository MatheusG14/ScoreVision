'use client'

import { useEffect, useMemo, useState } from 'react'
import { getClubePorSlug, iniciais, resolverClube, type Clube } from '@/lib/clubes'
import { carregarManifestoEscudos, type ManifestoEscudos, type EscudoInfo } from '@/lib/escudos'

export interface EscudoProps {
  /** Nome do clube (como vem da API) */
  nome?: string
  /** Sigla/código do clube (ex.: "FLA") */
  sigla?: string
  /** URL do escudo retornada pela API */
  logo?: string
  /** Slug direto, se já conhecido */
  slug?: string
  /** Tamanho em px — usar 20, 32, 48 ou 96 */
  tamanho?: number
  className?: string
  /** Fundo claro automático p/ escudos escuros no tema escuro */
  fundoClaro?: boolean
}

type Etapa = 'arquivo' | 'api' | 'clubes' | 'fallback'

const CACHE_KEY = 'scorevision:escudos'
const cacheMemoria = new Map<string, string>()
let manifestoGlobal: ManifestoEscudos | null | undefined

function norm(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

function lerCacheLocal(chave: string): string | null {
  try {
    const bruto = localStorage.getItem(`${CACHE_KEY}:${chave}`)
    return bruto ? JSON.parse(bruto) : null
  } catch {
    return null
  }
}

function gravarCacheLocal(chave: string, url: string) {
  try {
    localStorage.setItem(`${CACHE_KEY}:${chave}`, JSON.stringify(url))
  } catch {
    // localStorage indisponível — segue sem cache
  }
}

/** Acha o escudo no manifesto por slug, nome ou alias */
function buscarNoManifesto(m: ManifestoEscudos | null, nome?: string, sigla?: string, slug?: string): EscudoInfo | undefined {
  if (!m) return undefined
  if (slug && m.escudos[slug.toLowerCase()]) return m.escudos[slug.toLowerCase()]
  if (!nome && !sigla) return undefined
  const n = nome ? norm(nome) : ''
  const s = sigla ? sigla.toUpperCase() : ''
  for (const e of Object.values(m.escudos)) {
    if (e.sigla && s && e.sigla.toUpperCase() === s) return e
    if (e.nome && n && norm(e.nome) === n) return e
    if (n && e.aliases?.some((a) => norm(a) === n)) return e
  }
  return undefined
}

/** Monta a fila ordenada de candidatos para o escudo */
function montarCandidatos(
  clube: Clube | undefined,
  info: EscudoInfo | undefined,
  logo?: string
): string[] {
  const lista: string[] = []
  const add = (u?: string | null) => { if (u && !lista.includes(u)) lista.push(u) }

  // 1) Escudo importado (SVG ou PNG) em /escudos/
  add(info?.caminho)
  // 2) Logo da API
  add(logo)
  // 3) SVG local do projeto em /clubes/
  add(clube?.escudoLocal)
  return lista
}

/** Luminância relativa de uma cor hex (#rgb ou #rrggbb) — 0 (preto) a 1 (branco) */
function luminancia(hex: string): number {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  if (Number.isNaN(n)) return 0.5
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}

/** Escudo genérico: iniciais sobre círculo com as cores do clube */
function EscudoFallback({ nome, sigla, tamanho = 32, className }: EscudoProps & { nome: string }) {
  const clube = resolverClube(nome, sigla)
  const primaria = clube?.cores.primaria ?? '#334155'
  const secundaria = clube?.cores.secundaria ?? '#94a3b8'
  const texto = clube?.sigla ?? iniciais(nome)
  const fonte = Math.max(8, Math.round(tamanho * 0.38))

  // Clubes de escudo claro (ex.: São Paulo, Santos): círculo branco some no tema
  // claro — invertemos para selo com aro na cor secundária e texto legível.
  const clara = luminancia(primaria) > 0.82
  const fill = clara ? '#ffffff' : primaria
  const aro = clara ? secundaria : secundaria
  const corTexto = clara
    ? (luminancia(secundaria) > 0.55 ? '#0f172a' : secundaria)
    : '#ffffff'
  const strokeW = clara ? 4 : 2

  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 48 48"
      role="img"
      aria-label={`Escudo do ${nome}`}
      className={className}
      style={{ display: 'inline-block', flexShrink: 0 }}
    >
      <circle cx="24" cy="24" r="23" fill={fill} stroke={aro} strokeWidth={strokeW} />
      {!clara && <circle cx="24" cy="24" r="19" fill="none" stroke={secundaria} strokeWidth="1" opacity="0.6" />}
      <text
        x="24"
        y="24"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={fonte}
        fontWeight="700"
        fill={corTexto}
        fontFamily="system-ui, sans-serif"
        style={{ paintOrder: 'stroke', stroke: clara ? 'none' : 'rgba(0,0,0,0.15)', strokeWidth: 0.6 }}
      >
        {texto}
      </text>
    </svg>
  )
}

export default function Escudo({
  nome,
  sigla,
  logo,
  slug,
  tamanho = 32,
  className,
  fundoClaro,
}: EscudoProps) {
  const clube = useMemo(
    () => (slug ? getClubePorSlug(slug) : resolverClube(nome, sigla)),
    [nome, sigla, slug]
  )

  const [manifesto, setManifesto] = useState<ManifestoEscudos | null>(
    manifestoGlobal === undefined ? null : manifestoGlobal
  )

  useEffect(() => {
    let ativo = true
    if (manifestoGlobal === undefined) {
      carregarManifestoEscudos().then((m) => {
        manifestoGlobal = m
        if (ativo) setManifesto(m)
      })
    }
    return () => { ativo = false }
  }, [])

  const info = useMemo(
    () => buscarNoManifesto(manifesto, nome, sigla, slug ?? clube?.slug),
    [manifesto, nome, sigla, slug, clube]
  )

  const slugFinal = slug ?? clube?.slug ?? info?.slug
  const nomeExibicao = info?.nome ?? clube?.nome ?? nome ?? 'Clube'

  const candidatos = useMemo(
    () => montarCandidatos(clube, info, logo),
    [clube, info, logo]
  )

  const chaveCache = slugFinal ?? nomeExibicao
  const [idx, setIdx] = useState(0)
  const [src, setSrc] = useState<string | null>(() => {
    const cache = cacheMemoria.get(chaveCache) ?? lerCacheLocal(chaveCache)
    if (cache) return cache
    return candidatos[0] ?? null
  })

  // Re-resolve quando dados mudarem
  useEffect(() => {
    const cache = cacheMemoria.get(chaveCache) ?? lerCacheLocal(chaveCache)
    if (cache) {
      setSrc(cache)
      setIdx(Math.max(0, candidatos.indexOf(cache)))
    } else {
      setSrc(candidatos[0] ?? null)
      setIdx(0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveCache, candidatos.join('|')])

  if (src === null || idx >= candidatos.length) {
    return (
      <EscudoFallback
        nome={nomeExibicao}
        sigla={info?.sigla ?? clube?.sigla ?? sigla}
        tamanho={tamanho}
        className={className}
      />
    )
  }

  const avancar = () => {
    const proximo = idx + 1
    if (proximo < candidatos.length) {
      const url = candidatos[proximo]
      cacheMemoria.set(chaveCache, url)
      gravarCacheLocal(chaveCache, url)
      setSrc(url)
      setIdx(proximo)
    } else {
      setSrc(null)
      setIdx(candidatos.length)
    }
  }

  // Escudos de clubes de cores claras (ex.: São Paulo, Santos) ganham fundo
  // claro automático para não sumirem sobre o tema escuro.
  const usarFundoClaro =
    fundoClaro ?? info?.fundoClaro ?? (clube ? luminancia(clube.cores.primaria) > 0.82 : false)

  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        flexShrink: 0,
        borderRadius: '50%',
        ...(usarFundoClaro
          ? { background: 'rgba(255,255,255,0.92)', padding: '8%', boxShadow: '0 0 0 1px rgba(0,0,0,0.08)' }
          : {}),
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={`Escudo do ${nomeExibicao}`}
        width={tamanho}
        height={tamanho}
        loading="lazy"
        decoding="async"
        onError={avancar}
        style={{
          width: tamanho,
          height: tamanho,
          objectFit: 'contain',
          flexShrink: 0,
        }}
      />
    </span>
  )
}
