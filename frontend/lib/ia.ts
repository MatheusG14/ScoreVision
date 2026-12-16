// ============================================
// ScoreVision - Cliente da análise por IA
// Chama o proxy do backend (POST /api/ia/analise).
// Com USE_MOCK, gera respostas locais sem backend.
// ============================================

import { USE_MOCK, mockPartidasPorData } from './mock/data'
import { categoriaStatus } from './status'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

export interface AnaliseJogo {
  resumo: string
  pontos_chave: string[]
  melhor_casa: string[]
  melhor_fora: string[]
  probabilidades: {
    vitoria_casa: number
    empate: number
    vitoria_fora: number
    confianca: 'baixa' | 'media' | 'alta'
    fatores: string[]
  } | null
  momento: 'pre_jogo' | 'ao_vivo' | 'pos_jogo'
  base_dados: string[]
  atualizado_em: string
}

export interface RespostaIA {
  resposta: string
  pontos_chave: string[]
  base_dados: string[]
  atualizado_em: string
}

export interface ResultadoIA<T> {
  dados: T | null
  fonte: 'ia' | 'template' | 'cache' | 'mock'
  erro?: string
}

async function postAnalise<T>(body: Record<string, unknown>): Promise<ResultadoIA<T>> {
  try {
    const res = await fetch(`${API_URL}/api/ia/analise`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json()
    if (!res.ok) return { dados: null, fonte: 'template', erro: data?.error?.message || data?.message || `Erro ${res.status}` }
    if (body.tipo === 'jogo') return { dados: (data.analise ?? null) as T, fonte: data.fonte ?? 'ia' }
    return { dados: (data.resposta ?? null) as T, fonte: data.fonte ?? 'ia' }
  } catch {
    return { dados: null, fonte: 'template', erro: 'Backend de IA indisponível' }
  }
}

/** Mock local quando USE_MOCK=true ou backend falha — nunca inventa dados, usa os mocks */
function analiseMockJogo(jogoId: number): AnaliseJogo {
  const jogos = mockPartidasPorData()
  const jogo = jogos.find((j) => j.id === jogoId) ?? jogos[0]
  if (!jogo) {
    return {
      resumo: 'Não há dados suficientes para analisar esta partida no momento.',
      pontos_chave: [], melhor_casa: [], melhor_fora: [], probabilidades: null,
      momento: 'pre_jogo', base_dados: [], atualizado_em: new Date().toISOString(),
    }
  }
  const cat = categoriaStatus(jogo.status)
  const momento = cat === 'finalizado' ? 'pos_jogo' : cat === 'ao_vivo' ? 'ao_vivo' : 'pre_jogo'
  const hc = jogo.home_score ?? 0
  const ac = jogo.away_score ?? 0
  const resumo = momento === 'pos_jogo'
    ? `Partida finalizada: ${jogo.home_team_name ?? 'Mandante'} ${hc} x ${ac} ${jogo.away_team_name ?? 'Visitante'}.`
    : momento === 'ao_vivo'
      ? `Jogo em andamento: ${jogo.home_team_name} ${hc} x ${ac} ${jogo.away_team_name}.`
      : `Partida agendada: ${jogo.home_team_name} x ${jogo.away_team_name}.`
  return {
    resumo,
    pontos_chave: [
      `Status: ${jogo.status}${jogo.minute ? ` (${jogo.minute}')` : ''}`,
      jogo.league_name ? `Campeonato: ${jogo.league_name}` : '',
      jogo.stadium ? `Estádio: ${jogo.stadium}` : '',
    ].filter(Boolean),
    melhor_casa: [], melhor_fora: [],
    probabilidades: null,
    momento,
    base_dados: ['dados mockados'],
    atualizado_em: new Date().toISOString(),
  }
}

function respostaMock(pergunta: string): RespostaIA {
  const jogos = mockPartidasPorData()
  const aoVivo = jogos.filter((j) => categoriaStatus(j.status) === 'ao_vivo')
  const q = pergunta.toLowerCase()
  let resposta: string
  if (q.includes('vivo') || q.includes('agora')) {
    resposta = aoVivo.length
      ? `Neste momento há ${aoVivo.length} jogo(s) ao vivo: ${aoVivo.slice(0, 3).map((j) => `${j.home_team_name} ${j.home_score}x${j.away_score} ${j.away_team_name}`).join('; ')}.`
      : 'Nenhum jogo ao vivo no momento. Confira os próximos em Partidas.'
  } else if (q.includes('hoje')) {
    resposta = `Hoje há ${jogos.length} jogos no calendário. ${aoVivo.length ? `${aoVivo.length} ao vivo.` : 'Nenhum ao vivo agora.'}`
  } else {
    resposta = `Baseado nos dados disponíveis: ${jogos.length} jogos hoje, ${aoVivo.length} ao vivo. Para análises detalhadas de uma partida, abra o jogo e toque em "Analisar com IA".`
  }
  return { resposta, pontos_chave: [], base_dados: ['dados mockados'], atualizado_em: new Date().toISOString() }
}

export async function analisarJogoIA(jogoId: number): Promise<ResultadoIA<AnaliseJogo>> {
  if (USE_MOCK) return { dados: analiseMockJogo(jogoId), fonte: 'mock' }
  const r = await postAnalise<AnaliseJogo>({ tipo: 'jogo', jogoId })
  if (!r.dados) return { dados: analiseMockJogo(jogoId), fonte: 'mock', erro: r.erro }
  return r
}

export async function perguntarIA(pergunta: string): Promise<ResultadoIA<RespostaIA>> {
  if (USE_MOCK) return { dados: respostaMock(pergunta), fonte: 'mock' }
  const r = await postAnalise<RespostaIA>({ tipo: 'pergunta', pergunta })
  if (!r.dados) return { dados: respostaMock(pergunta), fonte: 'mock', erro: r.erro }
  return r
}
