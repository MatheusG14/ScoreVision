// ============================================
// Sincronização de favoritos: localStorage ↔
// Firestore (usuarios/{uid}/favoritos).
// Funciona offline: local é sempre a fonte
// imediata; a nuvem sincroniza quando há login.
// ============================================

import { adicionarFavorito, removerFavorito, listarFavoritos } from './firestore'
import { firebaseConfigurado, getFirebaseAuth } from './client'
import type { Favoritos } from '../favorites'

function uidLogado(): string | null {
  if (!firebaseConfigurado || typeof window === 'undefined') return null
  try {
    return getFirebaseAuth().currentUser?.uid ?? null
  } catch {
    return null
  }
}

/** Envia um favorito para a nuvem (se logado). Falhas são silenciosas. */
export function sincronizarFavoritoNaNuvem(tipo: 'time' | 'liga', refId: number | string, adicionar: boolean) {
  const uid = uidLogado()
  if (!uid) return
  const id = String(refId)
  const p = adicionar ? adicionarFavorito(uid, tipo, id) : removerFavorito(uid, tipo, id)
  p.catch(() => { /* offline — localStorage já tem */ })
}

/** Baixa favoritos da nuvem e mescla com os locais (união). */
export async function mesclarFavoritosDaNuvem(locais: Favoritos): Promise<Favoritos> {
  const uid = uidLogado()
  if (!uid) return locais
  try {
    const favs = await listarFavoritos(uid)
    const times = new Set(locais.times.map(String))
    const ligas = new Set(locais.ligas.map(String))
    for (const f of favs) {
      const idNum = Number(f.refId)
      if (f.tipo === 'time' && Number.isFinite(idNum)) times.add(String(idNum))
      if (f.tipo === 'liga' && Number.isFinite(idNum)) ligas.add(String(idNum))
    }
    return {
      times: [...times].map(Number).filter(Number.isFinite),
      ligas: [...ligas].map(Number).filter(Number.isFinite),
    }
  } catch {
    return locais
  }
}

/** Sobe todos os favoritos locais para a nuvem (migração de visitante → conta) */
export async function migrarFavoritosParaNuvem(fav: Favoritos) {
  const uid = uidLogado()
  if (!uid) return
  await Promise.all([
    ...fav.times.map((id) => adicionarFavorito(uid, 'time', String(id)).catch(() => {})),
    ...fav.ligas.map((id) => adicionarFavorito(uid, 'liga', String(id)).catch(() => {})),
    // times/ligas já são number[] — String() acima resolve
  ])
}

export {}
