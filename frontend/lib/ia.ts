// ============================================
// ScoreVision - Cliente da análise por IA
// Chama o proxy do backend (POST /api/ia/analise).
// Sem mock: se o backend falhar, retorna erro e a UI
// mostra "Indisponível" — nunca gera dados inventados.
// ============================================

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
  fonte: 'ia' | 'template' | 'cache'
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

export async function analisarJogoIA(jogoId: number): Promise<ResultadoIA<AnaliseJogo>> {
  return postAnalise<AnaliseJogo>({ tipo: 'jogo', jogoId })
}

export async function perguntarIA(pergunta: string): Promise<ResultadoIA<RespostaIA>> {
  return postAnalise<RespostaIA>({ tipo: 'pergunta', pergunta })
}
