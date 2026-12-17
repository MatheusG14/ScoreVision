// ============================================
// ScoreVision - Serviço Firestore
// Perfil, favoritos sincronizados, jogos em
// tempo real (onSnapshot com unsubscribe) e
// cache de análises IA. O cliente SÓ LÊ dados
// de futebol — escrita é exclusiva das Functions.
// ============================================

import './self-shim'
import {
  doc, getDoc, setDoc, collection, deleteDoc,
  query, where, orderBy, limit, startAfter, onSnapshot, serverTimestamp,
  getDocs,
  type Unsubscribe, type DocumentData, type QueryDocumentSnapshot,
} from 'firebase/firestore'
import { getFirebaseDb, firebaseConfigurado } from './client'
import type { User } from 'firebase/auth'

function db() {
  if (!firebaseConfigurado) throw new Error('Firebase não configurado')
  return getFirebaseDb()
}

// ---------- Tipos ----------

export interface PerfilUsuario {
  uid: string
  nome?: string
  email?: string
  fotoUrl?: string
  timeDoCoracao?: string
  preferencias?: { tema?: 'claro' | 'escuro' | 'sistema'; notificacoes?: boolean }
  plano?: string
  criadoEm?: unknown
}

export interface Favorito {
  id: string
  tipo: 'time' | 'liga' | 'jogo'
  refId: string
  criadoEm?: unknown
}

export interface JogoFirestore {
  id: string
  ligaId?: string
  ligaNome?: string
  mandante?: { id?: string; nome?: string; escudoUrl?: string }
  visitante?: { id?: string; nome?: string; escudoUrl?: string }
  placarMandante?: number | null
  placarVisitante?: number | null
  status?: string
  minuto?: number
  dataUtc?: string
  rodada?: string
  estadio?: string
}

// ---------- Perfil ----------

export async function obterPerfil(uid: string): Promise<PerfilUsuario | null> {
  const snap = await getDoc(doc(db(), 'usuarios', uid))
  return snap.exists() ? ({ uid, ...snap.data() } as PerfilUsuario) : null
}

/** Atualiza apenas campos permitidos (regras bloqueiam plano/claims) */
export async function atualizarPerfil(uid: string, dados: Partial<Pick<PerfilUsuario, 'nome' | 'fotoUrl' | 'timeDoCoracao' | 'preferencias'>>): Promise<void> {
  await setDoc(doc(db(), 'usuarios', uid), { ...dados, atualizadoEm: serverTimestamp() }, { merge: true })
}

// ---------- Favoritos (sincroniza entre dispositivos) ----------

export async function listarFavoritos(uid: string): Promise<Favorito[]> {
  const s = await getDocs(collection(db(), 'usuarios', uid, 'favoritos'))
  return s.docs.map((d) => ({ id: d.id, ...d.data() } as Favorito))
}

export async function adicionarFavorito(uid: string, tipo: Favorito['tipo'], refId: string): Promise<void> {
  // id determinístico evita duplicados: {tipo}_{refId}
  const id = `${tipo}_${refId}`
  await setDoc(doc(db(), 'usuarios', uid, 'favoritos', id), {
    tipo, refId, criadoEm: serverTimestamp(),
  })
}

export async function removerFavorito(uid: string, tipo: Favorito['tipo'], refId: string): Promise<void> {
  await deleteDoc(doc(db(), 'usuarios', uid, 'favoritos', `${tipo}_${refId}`))
}

/** Listener em tempo real dos favoritos do usuário */
export function observarFavoritos(uid: string, cb: (favs: Favorito[]) => void): Unsubscribe {
  return onSnapshot(collection(db(), 'usuarios', uid, 'favoritos'), (s) => {
    cb(s.docs.map((d) => ({ id: d.id, ...d.data() } as Favorito)))
  })
}

// ---------- Jogos (somente leitura; escrito pelas Functions) ----------

/** Jogos de uma data, em tempo real. Retorna unsubscribe. */
export function observarJogosPorData(
  dataUtc: string,
  cb: (jogos: JogoFirestore[]) => void,
  limite = 100
): Unsubscribe {
  const q = query(
    collection(db(), 'jogos'),
    where('dataUtc', '==', dataUtc),
    orderBy('dataUtc'),
    limit(limite)
  )
  return onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() } as JogoFirestore))))
}

/** Jogos ao vivo (status AO_VIVO/INTERVALO) em tempo real */
export function observarJogosAoVivo(cb: (jogos: JogoFirestore[]) => void, limite = 50): Unsubscribe {
  const q = query(
    collection(db(), 'jogos'),
    where('status', 'in', ['AO_VIVO', 'INTERVALO']),
    limit(limite)
  )
  return onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() } as JogoFirestore))))
}

/** Paginação: próxima página após um documento cursor */
export async function jogosPorDataPaginado(
  dataUtc: string,
  cursor: QueryDocumentSnapshot<DocumentData> | null,
  limite = 50
) {
  const constraints = [
    where('dataUtc', '==', dataUtc),
    orderBy('dataUtc'),
    limit(limite),
  ]
  const q = cursor
    ? query(collection(db(), 'jogos'), ...constraints, startAfter(cursor))
    : query(collection(db(), 'jogos'), ...constraints)
  return getDocs(q)
}

// ---------- Análises IA (cache compartilhado) ----------

export async function lerAnaliseIA(jogoId: string, momento: string) {
  const snap = await getDoc(doc(db(), 'analisesIA', `${jogoId}_${momento}`))
  return snap.exists() ? snap.data() : null
}

// ---------- Config ----------

export async function lerConfigApp(): Promise<Record<string, unknown> | null> {
  const snap = await getDoc(doc(db(), 'config', 'app'))
  return snap.exists() ? snap.data() : null
}
