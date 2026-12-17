'use client'

import { useCallback, useEffect, useState } from 'react'
import { lerFavoritosLocais, garantirTimeFavorito } from './favorites'

// ============================================
// "Meu time" — time principal do usuário.
// Persistido no dispositivo (localStorage), em
// camada própria para migrar a uma conta real
// depois. Times secundários = favoritos.times
// (exceto o principal).
// ============================================

const KEY = 'scorevision:meu-time:v1'
const VISTO_KEY = 'scorevision:meu-time:visto'

export interface MeuTime {
  principalId: number | null
}

function ler(): MeuTime {
  if (typeof window === 'undefined') return { principalId: null }
  try {
    const bruto = localStorage.getItem(KEY)
    if (bruto) {
      const parsed = JSON.parse(bruto)
      const id = Number(parsed?.principalId)
      return { principalId: Number.isFinite(id) && id > 0 ? id : null }
    }
    // Migração: primeiro favorito vira o time principal
    const favs = lerFavoritosLocais()
    if (favs.times.length > 0) {
      const principal = { principalId: favs.times[0] }
      gravar(principal)
      return principal
    }
    return { principalId: null }
  } catch {
    return { principalId: null }
  }
}

function gravar(m: MeuTime) {
  try {
    localStorage.setItem(KEY, JSON.stringify(m))
  } catch { /* storage bloqueado — ignora */ }
}

/** Já passou pelo onboarding de escolha de time (mesmo pulando)? */
export function jaEscolheuTime(): boolean {
  if (typeof window === 'undefined') return true
  try {
    return !!(localStorage.getItem(KEY) || localStorage.getItem(VISTO_KEY))
  } catch {
    return true
  }
}

export function marcarEscolhaTime() {
  try { localStorage.setItem(VISTO_KEY, '1') } catch { /* noop */ }
}

export function useMeuTime() {
  const [meuTime, setMeuTime] = useState<MeuTime>({ principalId: null })
  const [montado, setMontado] = useState(false)

  useEffect(() => {
    setMeuTime(ler())
    setMontado(true)
  }, [])

  const definirPrincipal = useCallback((id: number | null) => {
    setMeuTime((prev) => {
      const next = { principalId: id }
      gravar(next)
      return next
    })
    // Garante que o time principal também é seguido (favorito)
    if (id != null) garantirTimeFavorito(id)
  }, [])

  return { meuTime: montado ? meuTime : { principalId: null }, montado, definirPrincipal }
}
