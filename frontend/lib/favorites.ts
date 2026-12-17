'use client'

import { useCallback, useEffect, useState } from 'react'

// ============================================
// Favoritos (times e ligas) — localStorage.
// Estruturado para migrar a uma conta de usuário:
// basta trocar a camada de persistência.
// ============================================

const KEY = 'scorevision:favoritos:v1'

export interface Favoritos {
  times: number[]
  ligas: number[]
}

const VAZIO: Favoritos = { times: [], ligas: [] }

function ler(): Favoritos {
  if (typeof window === 'undefined') return VAZIO
  try {
    const bruto = localStorage.getItem(KEY)
    if (!bruto) return VAZIO
    const parsed = JSON.parse(bruto)
    return {
      times: Array.isArray(parsed.times) ? parsed.times : [],
      ligas: Array.isArray(parsed.ligas) ? parsed.ligas : [],
    }
  } catch {
    return VAZIO
  }
}

/** Lê os favoritos locais diretamente (para migração/sync) */
export function lerFavoritosLocais(): Favoritos {
  return ler()
}

function gravar(f: Favoritos) {
  try {
    localStorage.setItem(KEY, JSON.stringify(f))
  } catch {
    // storage cheio/bloqueado — ignora
  }
}

/** Garante que um time está nos favoritos (sem remover). Uso: "meu time". */
export function garantirTimeFavorito(id: number) {
  const f = ler()
  if (f.times.includes(id)) return
  const next = { ...f, times: [...f.times, id] }
  gravar(next)
  import('./firebase/favoritosSync').then((m) =>
    m.sincronizarFavoritoNaNuvem('time', id, true)
  ).catch(() => {})
}

export function useFavoritos() {
  const [favoritos, setFavoritos] = useState<Favoritos>(VAZIO)
  const [montado, setMontado] = useState(false)

  useEffect(() => {
    setFavoritos(ler())
    setMontado(true)
  }, [])

  const alternarTime = useCallback((id: number) => {
    setFavoritos((prev) => {
      const tem = prev.times.includes(id)
      const next = {
        ...prev,
        times: tem ? prev.times.filter((t) => t !== id) : [...prev.times, id],
      }
      gravar(next)
      // Sincroniza com a nuvem se houver sessão (fire-and-forget)
      import('./firebase/favoritosSync').then((m) =>
        m.sincronizarFavoritoNaNuvem('time', id, !tem)
      ).catch(() => {})
      return next
    })
  }, [])

  const alternarLiga = useCallback((id: number) => {
    setFavoritos((prev) => {
      const tem = prev.ligas.includes(id)
      const next = {
        ...prev,
        ligas: tem ? prev.ligas.filter((l) => l !== id) : [...prev.ligas, id],
      }
      gravar(next)
      import('./firebase/favoritosSync').then((m) =>
        m.sincronizarFavoritoNaNuvem('liga', id, !tem)
      ).catch(() => {})
      return next
    })
  }, [])

  // Mescla favoritos da nuvem quando o usuário estiver logado
  useEffect(() => {
    import('./firebase/favoritosSync').then((m) =>
      m.mesclarFavoritosDaNuvem(ler()).then((merged) => {
        if (JSON.stringify(merged) !== JSON.stringify(ler())) {
          setFavoritos(merged)
          gravar(merged)
        }
      })
    ).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [montado])

  return {
    favoritos: montado ? favoritos : VAZIO,
    montado,
    isTimeFavorito: (id: number) => favoritos.times.includes(id),
    isLigaFavorita: (id: number) => favoritos.ligas.includes(id),
    alternarTime,
    alternarLiga,
  }
}
