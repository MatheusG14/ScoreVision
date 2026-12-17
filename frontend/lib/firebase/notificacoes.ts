// ============================================
// Notificações push (FCM) — pede permissão só
// em contexto (após favoritar time), salva o
// token em usuarios/{uid}/dispositivos.
// ============================================

import './self-shim'
import { getToken, onMessage, type MessagePayload } from 'firebase/messaging'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { getFirebaseMessaging, firebaseConfigurado, getFirebaseDb } from './client'
import { getFirebaseAuth } from './client'

const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY

export async function pedirPermissaoENotificar(): Promise<'ok' | 'negado' | 'indisponivel'> {
  if (!firebaseConfigurado || !VAPID_KEY) return 'indisponivel'
  if (typeof Notification === 'undefined') return 'indisponivel'
  if (Notification.permission === 'denied') return 'negado'

  const perm = Notification.permission === 'granted'
    ? 'granted'
    : await Notification.requestPermission()
  if (perm !== 'granted') return 'negado'

  const messaging = await getFirebaseMessaging()
  if (!messaging) return 'indisponivel'

  try {
    const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: await navigator.serviceWorker.register('/firebase-messaging-sw.js') })
    const uid = getFirebaseAuth().currentUser?.uid
    if (token && uid) {
      await setDoc(doc(getFirebaseDb(), 'usuarios', uid, 'dispositivos', token.slice(0, 64)), {
        token, plataforma: 'web', atualizadoEm: serverTimestamp(),
      })
    }
    return 'ok'
  } catch {
    return 'indisponivel'
  }
}

export async function ouvirMensagensForeground(cb: (p: MessagePayload) => void) {
  const messaging = await getFirebaseMessaging()
  if (messaging) onMessage(messaging, cb)
}
