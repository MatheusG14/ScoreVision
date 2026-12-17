// ============================================
// ScoreVision - Configuração de classificações
// Zonas de classificação/rebaixamento por liga
// e detecção do formato da competição
// (tabela, mata-mata ou fase de liga + mata-mata).
// ============================================

import type { League, Match } from '@/lib/api'
import type { ZonaConfig } from '@/components/ClassificacaoTable'

export type FormatoCompeticao = 'table' | 'knockout' | 'mixed'

// Zonas por api_id (api-sports). Faixas são posições inclusivas.
const ZONAS_POR_API_ID: Record<number, ZonaConfig[]> = {
  // Brasileirão Série A (20 times)
  71: [
    { de: 1, ate: 6, label: 'Libertadores', classes: 'bg-blue-500' },
    { de: 7, ate: 7, label: 'Pré-Libertadores', classes: 'bg-cyan-400' },
    { de: 9, ate: 11, label: 'Sul-Americana', classes: 'bg-orange-400' },
    { de: 17, ate: 20, label: 'Rebaixamento', classes: 'bg-red-500' },
  ],
  // Brasileirão Série B (20 times)
  72: [
    { de: 1, ate: 4, label: 'Promoção', classes: 'bg-blue-500' },
    { de: 17, ate: 20, label: 'Rebaixamento', classes: 'bg-red-500' },
  ],
  // Premier League (20 times)
  39: [
    { de: 1, ate: 4, label: 'Champions League', classes: 'bg-blue-500' },
    { de: 5, ate: 5, label: 'Liga Europa', classes: 'bg-cyan-400' },
    { de: 18, ate: 20, label: 'Rebaixamento', classes: 'bg-red-500' },
  ],
  // LaLiga (20 times)
  140: [
    { de: 1, ate: 4, label: 'Champions League', classes: 'bg-blue-500' },
    { de: 6, ate: 6, label: 'Liga Europa', classes: 'bg-cyan-400' },
    { de: 17, ate: 17, label: 'Playoff', classes: 'bg-yellow-400' },
    { de: 18, ate: 20, label: 'Rebaixamento', classes: 'bg-red-500' },
  ],
  // Bundesliga (18 times)
  78: [
    { de: 1, ate: 4, label: 'Champions League', classes: 'bg-blue-500' },
    { de: 5, ate: 5, label: 'Liga Europa', classes: 'bg-cyan-400' },
    { de: 16, ate: 18, label: 'Rebaixamento', classes: 'bg-red-500' },
  ],
  // Ligue 1 (18 times)
  61: [
    { de: 1, ate: 3, label: 'Champions League', classes: 'bg-blue-500' },
    { de: 4, ate: 5, label: 'Liga Europa', classes: 'bg-cyan-400' },
    { de: 16, ate: 16, label: 'Playoff', classes: 'bg-yellow-400' },
    { de: 17, ate: 18, label: 'Rebaixamento', classes: 'bg-red-500' },
  ],
  // Serie A Italiana (20 times)
  135: [
    { de: 1, ate: 4, label: 'Champions League', classes: 'bg-blue-500' },
    { de: 5, ate: 6, label: 'Liga Europa', classes: 'bg-cyan-400' },
    { de: 18, ate: 20, label: 'Rebaixamento', classes: 'bg-red-500' },
  ],
  // Liga Portugal (18 times)
  13: [
    { de: 1, ate: 2, label: 'Champions League', classes: 'bg-blue-500' },
    { de: 3, ate: 4, label: 'Liga Europa', classes: 'bg-cyan-400' },
    { de: 16, ate: 18, label: 'Rebaixamento', classes: 'bg-red-500' },
  ],
  // Liga MX — sem rebaixamento; top 8 vai à liguilla
  11: [
    { de: 1, ate: 8, label: 'Liguilla', classes: 'bg-blue-500' },
  ],
  // Champions League — fase de liga (36 times)
  2: [
    { de: 1, ate: 8, label: 'Classificação direta', classes: 'bg-blue-500' },
    { de: 9, ate: 24, label: 'Repescagem', classes: 'bg-cyan-400' },
  ],
  // Europa League — fase de liga (36 times)
  3: [
    { de: 1, ate: 8, label: 'Classificação direta', classes: 'bg-blue-500' },
    { de: 9, ate: 24, label: 'Repescagem', classes: 'bg-cyan-400' },
  ],
  // Copa Libertadores — fase de liga
  128: [
    { de: 1, ate: 8, label: 'Oitavas de final', classes: 'bg-blue-500' },
    { de: 9, ate: 16, label: 'Repescagem', classes: 'bg-cyan-400' },
  ],
}

// Fallback por nome (ex.: ligas do modo mock cujo api_id não bate com a API real)
const ZONAS_POR_NOME: Array<[RegExp, ZonaConfig[]]> = [
  [
    /s[ée]rie c/i,
    [
      { de: 1, ate: 4, label: 'Promoção', classes: 'bg-blue-500' },
      { de: 17, ate: 20, label: 'Rebaixamento', classes: 'bg-red-500' },
    ],
  ],
]

export function zonasParaLiga(league?: League | null): ZonaConfig[] {
  if (!league) return []
  if (league.api_id && ZONAS_POR_API_ID[league.api_id]) return ZONAS_POR_API_ID[league.api_id]
  const nome = `${league.name} ${league.name_pt || ''}`
  for (const [re, zonas] of ZONAS_POR_NOME) {
    if (re.test(nome)) return zonas
  }
  return []
}

export function formatoParaLiga(league?: League | null): FormatoCompeticao {
  if (!league) return 'table'
  if (league.api_id === 2 || league.api_id === 3 || league.api_id === 128) return 'mixed'
  const tipo = (league.type || '').toLowerCase()
  const nome = `${league.name} ${league.name_pt || ''}`.toLowerCase()
  if (/copa do brasil|copa do mundo|world cup|copa del rey/.test(nome) || tipo === 'cup') {
    return 'knockout'
  }
  return 'table'
}

// --------------------------------------------
// Chaveamento (mata-mata)
// --------------------------------------------

const ORDEM_FASES: Array<[RegExp, number]> = [
  [/round of 128|1\/128/i, 0],
  [/round of 64|1\/64/i, 1],
  [/round of 32|1\/32/i, 2],
  [/round of 16|oitavas|1\/8/i, 3],
  [/quarter|quartas|1\/4/i, 4],
  [/semi|semifinal|hexafinal|1\/2/i, 5],
  [/3rd|third place|terceiro lugar/i, 6],
  [/final/i, 7],
]

export function ehMataMata(round?: string | null): boolean {
  if (!round) return false
  if (ORDEM_FASES.some(([re]) => re.test(round))) return true
  return /mata.?mata|knockout|eliminat|play.?off/i.test(round)
}

function faseIndex(round?: string | null): number {
  if (!round) return 50
  for (const [re, idx] of ORDEM_FASES) {
    if (re.test(round)) return idx
  }
  return ehMataMata(round) ? 40 : 60
}

export interface FaseChaveamento {
  nome: string
  jogos: Match[]
}

export function agruparPartidasPorFase(matches: Match[], somenteMataMata = false): FaseChaveamento[] {
  const filtro = somenteMataMata ? matches.filter((m) => ehMataMata(m.round)) : matches
  const grupos = new Map<string, Match[]>()
  for (const m of filtro) {
    const fase = m.round || 'Jogos'
    const lista = grupos.get(fase) || []
    lista.push(m)
    grupos.set(fase, lista)
  }
  return [...grupos.entries()]
    .map(([nome, jogos]) => ({
      nome,
      jogos: [...jogos].sort(
        (a, b) => new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime()
      ),
    }))
    .sort((a, b) => faseIndex(a.nome) - faseIndex(b.nome) || a.nome.localeCompare(b.nome, 'pt-BR'))
}
