// ============================================
// ScoreVision Functions - Análise por IA
// Callable `gerarAnalise`: exige auth + App Check,
// monta prompt com dados do Firestore, chama a API
// de IA (chave via Secret Manager) e cacheia em
// `analisesIA/{jogoId_momento}`.
// ============================================

import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { defineSecret } from 'firebase-functions/params'
import * as logger from 'firebase-functions/logger'
import { db } from './admin'

export const anthropicApiKey = defineSecret('ANTHROPIC_API_KEY')

const SISTEMA = `Você é um analista de futebol. Use SOMENTE os dados fornecidos no contexto.
Se um dado não existir, diga que não há informação. NUNCA invente estatísticas,
placares ou jogadores. Responda em português do Brasil, de forma objetiva e
acessível. Não faça recomendação de apostas.
Responda APENAS com JSON válido no formato solicitado.`

const LIMITE_POR_USUARIO = 30 // análises/dia

function momentoDoJogo(status?: string): string {
  if (status === 'FINALIZADO' || status === 'CANCELADO' || status === 'ADIADO') return 'pos_jogo'
  if (status === 'AGENDADO') return 'pre_jogo'
  return 'ao_vivo'
}

async function contarUso(uid: string): Promise<number> {
  const hoje = new Date().toISOString().split('T')[0]
  const ref = db.collection('usoIA').doc(`${uid}_${hoje}`)
  const snap = await ref.get()
  return snap.exists ? (snap.data()?.total ?? 0) : 0
}

async function incrementarUso(uid: string) {
  const hoje = new Date().toISOString().split('T')[0]
  const ref = db.collection('usoIA').doc(`${uid}_${hoje}`)
  await ref.set({ total: (await contarUso(uid)) + 1, atualizadoEm: new Date().toISOString() }, { merge: true })
}

export const gerarAnalise = onCall(
  {
    region: 'southamerica-east1',
    secrets: [anthropicApiKey],
    timeoutSeconds: 30,
    memory: '256MiB',
    enforceAppCheck: true, // exige App Check válido
  },
  async (request) => {
    const uid = request.auth?.uid
    if (!uid) throw new HttpsError('unauthenticated', 'Login necessário para análises de IA.')

    const { jogoId } = request.data as { jogoId?: string }
    if (!jogoId || typeof jogoId !== 'string') {
      throw new HttpsError('invalid-argument', 'jogoId é obrigatório.')
    }

    // Rate limit por usuário
    if ((await contarUso(uid)) >= LIMITE_POR_USUARIO) {
      throw new HttpsError('resource-exhausted', 'Limite diário de análises atingido.')
    }

    // Cache compartilhado por jogo+momento
    const jogoSnap = await db.collection('jogos').doc(jogoId).get()
    if (!jogoSnap.exists) throw new HttpsError('not-found', 'Partida não encontrada.')
    const jogo = jogoSnap.data()!
    const momento = momentoDoJogo(jogo.status)
    const cacheId = `${jogoId}_${momento}`

    const cacheSnap = await db.collection('analisesIA').doc(cacheId).get()
    if (cacheSnap.exists) return { analise: cacheSnap.data(), fonte: 'cache' }

    // Monta contexto com eventos/estatísticas quando existirem
    const [eventosSnap, statsSnap] = await Promise.all([
      db.collection('jogos').doc(jogoId).collection('eventos').limit(20).get(),
      db.collection('jogos').doc(jogoId).collection('estatisticas').get(),
    ])

    const contexto = {
      partida: jogo,
      eventos: eventosSnap.docs.map((d) => d.data()),
      estatisticas: statsSnap.docs.map((d) => d.data()),
    }

    const prompt = `Analise esta partida e responda em JSON:
{"resumo":"2-3 frases","pontos_chave":["..."],"melhor_mandante":["..."],"melhor_visitante":["..."],"probabilidades":{"vitoria_mandante":0-100,"empate":0-100,"vitoria_visitante":0-100,"confianca":"baixa|media|alta","fatores":["..."]} ou null}

Regras: probabilidades devem somar ~100 e refletir APENAS os dados. Se não houver dados suficientes, retorne probabilidades null e explique em pontos_chave.

DADOS:
${JSON.stringify(contexto)}`

    const key = anthropicApiKey.value()
    if (!key) {
      // Fallback determinístico — nunca inventa dados
      const analise = analiseTemplate(jogo)
      await db.collection('analisesIA').doc(cacheId).set({ ...analise, fonte: 'template', atualizadoEm: new Date().toISOString() })
      return { analise, fonte: 'template' }
    }

    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 20000)
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
          max_tokens: 900,
          system: SISTEMA,
          messages: [{ role: 'user', content: prompt }],
        }),
      })
      if (!res.ok) throw new Error(`Anthropic ${res.status}`)
      const data = (await res.json()) as { content: Array<{ text: string }> }
      const texto = data.content?.[0]?.text ?? ''
      const analise = parseJson(texto) ?? analiseTemplate(jogo)
      analise.fonte = 'ia'
      analise.atualizadoEm = new Date().toISOString()
      await db.collection('analisesIA').doc(cacheId).set(analise)
      await incrementarUso(uid)
      return { analise, fonte: 'ia' }
    } catch (e) {
      logger.warn({ err: e }, 'IA falhou — usando template')
      const analise = analiseTemplate(jogo)
      await db.collection('analisesIA').doc(cacheId).set({ ...analise, fonte: 'template', atualizadoEm: new Date().toISOString() })
      return { analise, fonte: 'template' }
    } finally {
      clearTimeout(timeout)
    }
  }
)

function parseJson(texto: string): any {
  const limpo = texto.replace(/```json|```/g, '').trim()
  try { return JSON.parse(limpo) } catch {
    const i = limpo.indexOf('{'); const f = limpo.lastIndexOf('}')
    if (i >= 0 && f > i) { try { return JSON.parse(limpo.slice(i, f + 1)) } catch { /* noop */ } }
    return null
  }
}

function analiseTemplate(jogo: any) {
  const hc = jogo.placarMandante ?? 0
  const ac = jogo.placarVisitante ?? 0
  const momento = momentoDoJogo(jogo.status)
  const resumo = momento === 'pos_jogo'
    ? `Partida finalizada: ${jogo.mandante?.nome} ${hc} x ${ac} ${jogo.visitante?.nome}.`
    : momento === 'ao_vivo'
      ? `Jogo em andamento: ${jogo.mandante?.nome} ${hc} x ${ac} ${jogo.visitante?.nome}.`
      : `Partida agendada: ${jogo.mandante?.nome} x ${jogo.visitante?.nome}.`
  return {
    resumo,
    pontos_chave: [`Status: ${jogo.status}${jogo.minuto ? ` (${jogo.minuto}')` : ''}`, jogo.ligaNome ? `Campeonato: ${jogo.ligaNome}` : ''].filter(Boolean),
    melhor_mandante: [], melhor_visitante: [], probabilidades: null, momento,
  }
}
