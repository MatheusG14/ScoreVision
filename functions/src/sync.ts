// ============================================
// ScoreVision Functions - Sincronização de dados
// Busca a API-Football e grava jogos/
// classificações no Firestore (Admin SDK).
// Chave da API via secrets — nunca no front.
// ============================================

import { onSchedule } from 'firebase-functions/v2/scheduler'
import { defineSecret } from 'firebase-functions/params'
import * as logger from 'firebase-functions/logger'
import { db } from './admin'

export const footballApiKey = defineSecret('FOOTBALL_API_KEY')

const API_BASE = process.env.FOOTBALL_API_BASE_URL || 'https://v3.football.api-sports.io'

interface ApiResponse<T> { response?: T[] }

async function apiGet<T>(path: string, params: Record<string, string>, key: string): Promise<T[]> {
  const url = new URL(`${API_BASE}${path}`)
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
  const res = await fetch(url.toString(), {
    headers: { 'x-apisports-key': key },
    signal: AbortSignal.timeout(15000),
  })
  if (res.status === 429) {
    // Rate limit: espera e tenta uma vez mais
    await new Promise((r) => setTimeout(r, 5000))
    const retry = await fetch(url.toString(), { headers: { 'x-apisports-key': key }, signal: AbortSignal.timeout(15000) })
    if (!retry.ok) throw new Error(`API ${retry.status}`)
    return ((await retry.json()) as ApiResponse<T>).response ?? []
  }
  if (!res.ok) throw new Error(`API ${res.status}`)
  return ((await res.json()) as ApiResponse<T>).response ?? []
}

function hojeUtc(): string {
  return new Date().toISOString().split('T')[0]
}

/** Sincroniza jogos de uma data para a coleção `jogos` */
async function sincronizarJogosDaData(data: string, key: string) {
  const fixtures = await apiGet<any>('/fixtures', { date: data }, key)
  const batch = db.batch()
  let gravados = 0

  for (const f of fixtures) {
    const id = String(f.fixture?.id)
    if (!id) continue
    const doc = {
      ligaId: String(f.league?.id ?? ''),
      ligaNome: f.league?.name ?? '',
      ligaLogo: f.league?.logo ?? '',
      mandante: {
        id: String(f.teams?.home?.id ?? ''),
        nome: f.teams?.home?.name ?? '',
        escudoUrl: f.teams?.home?.logo ?? '',
      },
      visitante: {
        id: String(f.teams?.away?.id ?? ''),
        nome: f.teams?.away?.name ?? '',
        escudoUrl: f.teams?.away?.logo ?? '',
      },
      placarMandante: f.goals?.home ?? null,
      placarVisitante: f.goals?.away ?? null,
      placarIntervalo: { casa: f.score?.halftime?.home ?? null, fora: f.score?.halftime?.away ?? null },
      status: mapearStatus(f.fixture?.status?.short),
      minuto: f.fixture?.status?.elapsed ?? null,
      dataUtc: f.fixture?.date ?? '',
      rodada: f.league?.round ?? '',
      estadio: f.fixture?.venue?.name ?? '',
      cidade: f.fixture?.venue?.city ?? '',
      atualizadoEm: new Date().toISOString(),
    }
    batch.set(db.collection('jogos').doc(id), doc, { merge: true })
    gravados++
  }
  if (gravados) await batch.commit()
  return gravados
}

function mapearStatus(s?: string): string {
  switch (s) {
    case '1H': case '2H': case 'ET': case 'BT': case 'P': return 'AO_VIVO'
    case 'HT': return 'INTERVALO'
    case 'FT': case 'AET': case 'PEN': return 'FINALIZADO'
    case 'NS': case 'TBD': return 'AGENDADO'
    case 'PST': return 'ADIADO'
    case 'CANC': case 'ABD': return 'CANCELADO'
    default: return 'OUTRO'
  }
}

// Roda a cada 5 min: jogos de hoje (ao vivo mudam rápido)
export const syncJogos = onSchedule(
  { schedule: 'every 5 minutes', region: 'southamerica-east1', secrets: [footballApiKey], timeoutSeconds: 300 },
  async () => {
    const key = footballApiKey.value()
    if (!key) { logger.warn('FOOTBALL_API_KEY não configurada'); return }
    try {
      const n = await sincronizarJogosDaData(hojeUtc(), key)
      logger.info({ data: hojeUtc(), jogos: n }, 'syncJogos concluído')
    } catch (e) {
      logger.error(e, 'syncJogos falhou')
    }
  }
)

// Roda 1x/dia: classificação das ligas ativas do catálogo
export const syncClassificacoes = onSchedule(
  { schedule: 'every day 06:00', region: 'southamerica-east1', secrets: [footballApiKey], timeoutSeconds: 540 },
  async () => {
    const key = footballApiKey.value()
    if (!key) return
    // Lê ligas ativas do Firestore (populadas pelo seed/importador)
    const ligas = await db.collection('ligas').where('ativa', '==', true).get()
    const ano = new Date().getFullYear()
    for (const doc of ligas.docs) {
      const liga = doc.data()
      try {
        const standings = await apiGet<any>('/standings', { league: liga.apiId, season: String(liga.temporadaAtual ?? ano) }, key)
        for (const s of standings) {
          const tabela = (s.league?.standings?.[0] ?? []).map((t: any) => ({
            posicao: t.rank, timeId: String(t.team?.id), timeNome: t.team?.name,
            escudoUrl: t.team?.logo, jogos: t.all?.played, vitorias: t.all?.win,
            empates: t.all?.draw, derrotas: t.all?.lose,
            golsPro: t.all?.goals?.for, golsContra: t.all?.goals?.against,
            pontos: t.points,
          }))
          await db.collection('classificacoes').doc(`${doc.id}_${liga.temporadaAtual ?? ano}_${s.league?.id ?? ''}`)
            .set({ ligaId: doc.id, temporada: liga.temporadaAtual ?? ano, grupo: s.league?.name ?? '', tabela, atualizadoEm: new Date().toISOString() }, { merge: true })
        }
      } catch (e) {
        logger.warn({ liga: doc.id, err: e }, 'falha ao sincronizar classificação')
      }
    }
  }
)
