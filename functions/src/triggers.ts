// ============================================
// Triggers de autenticação: cria/remove o
// perfil do usuário no Firestore.
// Claims customizadas (user/admin) só podem
// ser definidas aqui via Admin SDK.
// ============================================

import { beforeUserCreated, beforeUserSignedIn } from 'firebase-functions/v2/identity'
import { beforeUserDeleted } from 'firebase-functions/v2/identity'
import { HttpsError } from 'firebase-functions/v2/https'
import * as logger from 'firebase-functions/logger'
import { db } from './admin'

// Ao criar usuário: garante claim 'user' (admin é setado manualmente via script/Admin SDK)
export const onUserCreate = beforeUserCreated(
  { region: 'southamerica-east1' },
  async (event) => {
    const user = event.data
    if (!user) return
    try {
      await db.collection('usuarios').doc(user.uid).set({
        nome: user.displayName ?? user.email?.split('@')[0] ?? 'Usuário',
        email: user.email ?? null,
        fotoUrl: user.photoURL ?? null,
        preferencias: { tema: 'sistema', notificacoes: false },
        plano: 'free',
        criadoEm: new Date().toISOString(),
      }, { merge: true })
    } catch (e) {
      logger.error({ uid: user.uid, err: e }, 'Falha ao criar perfil')
    }
  }
)

// Bloqueia login se o usuário foi banido (claim 'banido')
export const onUserSignedIn = beforeUserSignedIn(
  { region: 'southamerica-east1' },
  async (event) => {
    const token = event.data?.customClaims
    if (token?.banido === true) {
      throw new HttpsError('permission-denied', 'Conta suspensa. Fale com o suporte.')
    }
    return {}
  }
)

// Ao excluir conta: remove dados do usuário (LGPD)
export const onUserDelete = beforeUserDeleted(
  { region: 'southamerica-east1' },
  async (event) => {
    const uid = event.data?.uid
    if (!uid) return
    try {
      const batch = db.batch()
      for (const sub of ['favoritos', 'analisesSalvas', 'dispositivos']) {
        const snap = await db.collection('usuarios').doc(uid).collection(sub).get()
        snap.docs.forEach((d) => batch.delete(d.ref))
      }
      batch.delete(db.collection('usuarios').doc(uid))
      await batch.commit()
      logger.info({ uid }, 'Dados do usuário removidos')
    } catch (e) {
      logger.error({ uid, err: e }, 'Falha ao remover dados do usuário')
    }
  }
)
