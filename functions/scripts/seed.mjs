// ============================================
// Seed do Firestore Emulator — dados de exemplo.
// Uso: FIRESTORE_EMULATOR_HOST=localhost:8080 node scripts/seed.mjs
// (rode dentro de functions/, após npm install)
// ============================================

import { initializeApp } from 'firebase-admin/app'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'

process.env.FIRESTORE_EMULATOR_HOST ||= 'localhost:8080'
initializeApp({ projectId: 'scorevision-dev' })
const db = getFirestore()

const ligas = [
  { slug: 'brasileirao-a', nome: 'Brasileirão Série A', pais: 'Brasil', tipo: 'pontos_corridos', apiId: 71, ativa: true, temporadaAtual: 2025, ordem: 1 },
  { slug: 'premier-league', nome: 'Premier League', pais: 'Inglaterra', tipo: 'pontos_corridos', apiId: 39, ativa: true, temporadaAtual: 2025, ordem: 50 },
  { slug: 'libertadores', nome: 'Copa Libertadores', pais: 'América do Sul', tipo: 'grupos', apiId: 13, ativa: true, temporadaAtual: 2025, ordem: 20 },
]

const times = [
  { id: 'time_flamengo', nome: 'Flamengo', sigla: 'FLA', escudoUrl: 'https://media.api-sports.io/football/teams/529.png', ligaIds: ['brasileirao-a'], estadio: 'Maracanã' },
  { id: 'time_palmeiras', nome: 'Palmeiras', sigla: 'PAL', escudoUrl: 'https://media.api-sports.io/football/teams/530.png', ligaIds: ['brasileirao-a'], estadio: 'Allianz Parque' },
  { id: 'time_liverpool', nome: 'Liverpool', sigla: 'LIV', escudoUrl: 'https://media.api-sports.io/football/teams/40.png', ligaIds: ['premier-league'], estadio: 'Anfield' },
]

const hoje = new Date().toISOString().split('T')[0]
const jogos = [
  { id: 'jogo_1', ligaId: 'brasileirao-a', ligaNome: 'Brasileirão Série A',
    mandante: { id: 'time_flamengo', nome: 'Flamengo', escudoUrl: '' }, visitante: { id: 'time_palmeiras', nome: 'Palmeiras', escudoUrl: '' },
    placarMandante: 2, placarVisitante: 1, status: 'AO_VIVO', minuto: 67, dataUtc: `${hoje}T22:30:00.000Z`, rodada: 'Rodada 10', estadio: 'Maracanã' },
  { id: 'jogo_2', ligaId: 'premier-league', ligaNome: 'Premier League',
    mandante: { id: 'time_liverpool', nome: 'Liverpool', escudoUrl: '' }, visitante: { id: 'time_palmeiras', nome: 'Palmeiras', escudoUrl: '' },
    placarMandante: null, placarVisitante: null, status: 'AGENDADO', minuto: null, dataUtc: `${hoje}T19:00:00.000Z`, rodada: 'Rodada 20', estadio: 'Anfield' },
]

const batch = db.batch()
for (const l of ligas) batch.set(db.collection('ligas').doc(l.slug), { ...l, logo: '', criadoEm: Timestamp.now() })
for (const t of times) batch.set(db.collection('times').doc(t.id), { ...t, criadoEm: Timestamp.now() })
for (const j of jogos) batch.set(db.collection('jogos').doc(j.id), { ...j, atualizadoEm: new Date().toISOString() })
await batch.commit()

await db.collection('config').doc('app').set({ modoManutencao: false, versaoMinima: '1.0.0' }, { merge: true })
console.log('✅ Seed concluído:', ligas.length, 'ligas,', times.length, 'times,', jogos.length, 'jogos')
process.exit(0)
