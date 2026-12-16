// ============================================
// Notificações push (FCM): dispara quando um
// jogo de time favorito muda de status
// (início, gol, fim). Tokens em
// usuarios/{uid}/dispositivos + tópicos.
// ============================================

import { onDocumentWritten } from 'firebase-functions/v2/firestore'
import * as logger from 'firebase-functions/logger'
import { getMessaging } from 'firebase-admin/messaging'
import { db } from './admin'

function statusMudou(de: any, da: any): { tipo: 'inicio' | 'gol' | 'fim' | null; placar?: string } {
  const stNovo = de?.status
  const stAntigo = da?.status
  const pc = `${de?.placarMandante ?? 0}-${de?.placarVisitante ?? 0}`
  const pcAntigo = `${da?.placarMandante ?? 0}-${da?.placarVisitante ?? 0}`

  if (stNovo === 'AO_VIVO' && stAntigo !== 'AO_VIVO') return { tipo: 'inicio', placar: pc }
  if (stNovo === 'FINALIZADO' && stAntigo !== 'FINALIZADO') return { tipo: 'fim', placar: pc }
  if (pc !== pcAntigo && stNovo === 'AO_VIVO') return { tipo: 'gol', placar: pc }
  return { tipo: null }
}

function mensagemPara(tipo: string, jogo: any): { title: string; body: string } {
  const times = `${jogo.mandante?.nome ?? '?'} x ${jogo.visitante?.nome ?? '?'}`
  switch (tipo) {
    case 'inicio': return { title: '⚽ Jogo começou', body: `${times} está ao vivo!` }
    case 'gol': return { title: '🥅 Gol!', body: `${times} — placar ${jogo.placarMandante} x ${jogo.placarVisitante}` }
    case 'fim': return { title: '🏁 Fim de jogo', body: `${times} terminou ${jogo.placarMandante} x ${jogo.placarVisitante}` }
    default: return { title: 'ScoreVision', body: times }
  }
}

export const notificarJogoAtualizado = onDocumentWritten(
  { document: 'jogos/{jogoId}', region: 'southamerica-east1' },
  async (event) => {
    const depois = event.data?.after?.data()
    const antes = event.data?.before?.data()
    if (!depois) return

    const { tipo } = statusMudou(depois, antes)
    if (!tipo) return

    const timeIds = [depois.mandante?.id, depois.visitante?.id].filter(Boolean)
    if (!timeIds.length) return

    // Encontra usuários que favoritaram um dos times
    const favs = await db.collectionGroup('favoritos')
      .where('tipo', '==', 'time')
      .where('refId', 'in', timeIds)
      .get()

    const uids = [...new Set(favs.docs.map((d) => d.ref.parent.parent?.id).filter(Boolean))] as string[]
    if (!uids.length) return

    // Coleta tokens válidos
    const tokens: string[] = []
    for (const uid of uids.slice(0, 500)) { // teto de segurança
      const devs = await db.collection('usuarios').doc(uid).collection('dispositivos').get()
      devs.docs.forEach((d) => { const t = d.data()?.token; if (t) tokens.push(t) })
    }
    if (!tokens.length) return

    const { title, body } = mensagemPara(tipo, depois)
    try {
      const resp = await getMessaging().sendEachForMulticast({
        tokens,
        notification: { title, body },
        data: { jogoId: event.params.jogoId, tipo },
        android: { priority: 'high' },
        apns: { payload: { aps: { sound: 'default' } } },
      })
      // Remove tokens inválidos
      const invalidos = resp.responses
        .map((r, i) => (r.error && /registration-token-not-registered|invalid/.test(r.error.code) ? tokens[i] : null))
        .filter(Boolean) as string[]
      for (const uid of uids.slice(0, 500)) {
        const devs = await db.collection('usuarios').doc(uid).collection('dispositivos').get()
        for (const d of devs.docs) {
          if (invalidos.includes(d.data()?.token)) await d.ref.delete()
        }
      }
      logger.info({ tipo, enviados: resp.successCount, falhas: resp.failureCount }, 'notificações enviadas')
    } catch (e) {
      logger.error(e, 'Falha ao enviar FCM')
    }
  }
)
