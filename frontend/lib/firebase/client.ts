// ============================================
// ScoreVision - Inicialização do Firebase (SDK modular v9+)
// Uma única instância do app; auth, db, storage,
// messaging, functions e analytics exportados.
// Configuração via NEXT_PUBLIC_FIREBASE_* (não é
// segredo — a segurança vem das Security Rules).
// ============================================

import './self-shim'
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app'
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth'
import {
  initializeFirestore,
  connectFirestoreEmulator,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'
import { getStorage, connectStorageEmulator, type FirebaseStorage } from 'firebase/storage'
import { getFunctions, connectFunctionsEmulator, type Functions } from 'firebase/functions'
import { getMessaging, isSupported, type Messaging } from 'firebase/messaging'
import { getAnalytics, isSupported as analyticsSupported, type Analytics } from 'firebase/analytics'
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
}

export const firebaseConfigurado = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)

function criarApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(firebaseConfig as Record<string, string>)
}

export const app = firebaseConfigurado ? criarApp() : (null as unknown as FirebaseApp)

let _auth: Auth | null = null
let _db: Firestore | null = null
let _storage: FirebaseStorage | null = null
let _functions: Functions | null = null
let _messaging: Messaging | null = null
let _analytics: Analytics | null = null
let _appCheck: AppCheck | null = null

function lazy<T>(getter: () => T): T {
  // lazy para não quebrar o build quando as envs não existem
  return getter()
}

export function getFirebaseAuth(): Auth {
  if (!_auth) {
    _auth = getAuth(app)
    if (process.env.NEXT_PUBLIC_USE_EMULATORS === 'true') {
      connectAuthEmulator(_auth, 'http://localhost:9099', { disableWarnings: true })
    }
  }
  return _auth
}

export function getFirebaseDb(): Firestore {
  if (!_db) {
    _db = initializeFirestore(app, {
      // Persistência offline: cache local multi-aba
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })
    if (process.env.NEXT_PUBLIC_USE_EMULATORS === 'true') {
      connectFirestoreEmulator(_db, 'localhost', 8080)
    }
  }
  return _db
}

export function getFirebaseStorage(): FirebaseStorage {
  if (!_storage) {
    _storage = getStorage(app)
    if (process.env.NEXT_PUBLIC_USE_EMULATORS === 'true') {
      connectStorageEmulator(_storage, 'localhost', 9199)
    }
  }
  return _storage
}

export function getFirebaseFunctions(): Functions {
  if (!_functions) {
    _functions = getFunctions(app, 'southamerica-east1')
    if (process.env.NEXT_PUBLIC_USE_EMULATORS === 'true') {
      connectFunctionsEmulator(_functions, 'localhost', 5001)
    }
  }
  return _functions
}

export async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (_messaging) return _messaging
  if (!(await isSupported())) return null
  _messaging = getMessaging(app)
  return _messaging
}

export async function getFirebaseAnalytics(): Promise<Analytics | null> {
  if (_analytics) return _analytics
  if (await analyticsSupported()) _analytics = getAnalytics(app)
  return _analytics
}

/** App Check (reCAPTCHA v3) — site key pública por ambiente */
export function getAppCheck(): AppCheck | null {
  if (_appCheck) return _appCheck
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY
  if (!siteKey || process.env.NODE_ENV === 'test') return null
  try {
    _appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    })
  } catch {
    _appCheck = null
  }
  return _appCheck
}
