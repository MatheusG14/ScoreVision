'use client'

import { useEffect, useRef } from 'react'

/**
 * Hook de polling que:
 * - executa o callback imediatamente e a cada `intervalMs`
 * - pausa quando a aba está oculta (visibilitychange)
 * - retoma (com fetch imediato) quando a aba volta ao foco
 * - evita chamadas sobrepostas
 */
export function usePolling(
  callback: () => void | Promise<void>,
  intervalMs: number,
  deps: unknown[] = []
) {
  const callbackRef = useRef(callback)
  const emVoo = useRef(false)

  useEffect(() => {
    callbackRef.current = callback
  }, [callback])

  useEffect(() => {
    const tick = async () => {
      if (emVoo.current) return
      if (typeof document !== 'undefined' && document.hidden) return
      emVoo.current = true
      try {
        await callbackRef.current()
      } finally {
        emVoo.current = false
      }
    }

    tick()
    const intervalo = setInterval(tick, intervalMs)

    const aoMudarVisibilidade = () => {
      if (!document.hidden) tick()
    }
    document.addEventListener('visibilitychange', aoMudarVisibilidade)

    return () => {
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', aoMudarVisibilidade)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intervalMs, ...deps])
}
