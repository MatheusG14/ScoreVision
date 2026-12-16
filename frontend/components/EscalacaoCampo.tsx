'use client'

import { useMemo } from 'react'
import type { LineupPlayer } from '@/lib/api'
import { cn } from '@/lib/utils'

interface Props {
  /** Formação no formato "4-3-3", "4-4-2" etc. */
  formacao?: string
  titulares: LineupPlayer[]
  /** Eventos por jogador (gol, cartão...) — mapa player_name → badges */
  eventosPorJogador?: Map<string, { tipo: string; minuto?: number }[]>
  className?: string
}

const ICONES_EVENTO: Record<string, { simbolo: string; cor: string }> = {
  goal: { simbolo: '⚽', cor: 'text-green-600' },
  card_yellow: { simbolo: '🟨', cor: '' },
  card_red: { simbolo: '🟥', cor: '' },
  substitution: { simbolo: '🔄', cor: 'text-blue-500' },
}

/**
 * Campo de futebol em SVG com jogadores posicionados pela formação.
 * ViewBox retrato (100x150): ataque no topo, goleiro embaixo.
 */
export function EscalacaoCampo({ formacao, titulares, eventosPorJogador, className }: Props) {
  // Extrai linhas da formação: "4-3-3" → [4,3,3]; fallback 4-4-2
  const linhasFormacao = useMemo(() => {
    const nums = (formacao || '4-4-2').split('-').map((n) => parseInt(n, 10)).filter((n) => !isNaN(n) && n > 0)
    return nums.length >= 2 ? nums : [4, 4, 2]
  }, [formacao])

  // Distribui titulares: 1º = goleiro; demais nas linhas (ataque→defesa invertido)
  const posicoes = useMemo(() => {
    if (!titulares.length) return []
    const resultado: { jogador: LineupPlayer; x: number; y: number }[] = []

    // Goleiro (primeiro da lista ou posição G)
    const goleiro = titulares.find((p) => /goleiro|goalkeeper|\bG\b/i.test(p.position || '')) || titulares[0]
    resultado.push({ jogador: goleiro, x: 50, y: 140 })

    const resto = titulares.filter((p) => p !== goleiro)

    // Linhas de baixo pra cima: última linha da formação = defesa (perto do GK)
    const linhasInvertidas = [...linhasFormacao].reverse() // [ataque ... defesa]
    let idx = 0
    linhasInvertidas.forEach((quantidade, linhaIdx) => {
      // y: defesa perto do goleiro (y~115), ataque topo (y~20)
      const y = 115 - linhaIdx * ((115 - 20) / Math.max(linhasInvertidas.length - 1, 1))
      for (let i = 0; i < quantidade && idx < resto.length; i++) {
        const x = ((i + 1) / (quantidade + 1)) * 100
        resultado.push({ jogador: resto[idx++], x, y })
      }
    })
    // Jogadores excedentes (reserva na lista de titulares) — fileira extra no topo
    while (idx < resto.length) {
      const x = ((idx - resto.length + linhasInvertidas[0] + 1) / (linhasInvertidas[0] + 1)) * 100
      resultado.push({ jogador: resto[idx++], x, y: 12 })
    }
    return resultado
  }, [titulares, linhasFormacao])

  return (
    <svg
      viewBox="0 0 100 150"
      className={cn('w-full max-w-[280px] rounded-lg border border-green-700/30 bg-gradient-to-b from-green-700 to-green-800 dark:from-green-800 dark:to-green-900', className)}
      role="img"
      aria-label={`Campo com escalação ${formacao || ''}`}
    >
      {/* Marcações do campo */}
      <rect x="1" y="1" width="98" height="148" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" />
      <line x1="1" y1="75" x2="99" y2="75" stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" />
      <circle cx="50" cy="75" r="12" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" />
      <rect x="20" y="1" width="60" height="16" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" />
      <rect x="30" y="1" width="40" height="7" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" />
      <rect x="20" y="133" width="60" height="16" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" />
      <rect x="30" y="142" width="40" height="7" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="0.8" />

      {/* Jogadores */}
      {posicoes.map(({ jogador, x, y }) => {
        const eventos = eventosPorJogador?.get(jogador.player_name || '') || []
        const ultimoNome = (jogador.player_name || '').split(' ').slice(-1)[0]
        return (
          <g key={jogador.id} transform={`translate(${x}, ${y})`}>
            <circle r="6" fill="white" stroke="#1f2937" strokeWidth="0.8" />
            <text
              y="2.2"
              textAnchor="middle"
              fontSize="4.5"
              fontWeight="700"
              fill="#111827"
              fontFamily="system-ui, sans-serif"
            >
              {jogador.shirt_number ?? ''}
            </text>
            <text
              y="11"
              textAnchor="middle"
              fontSize="3"
              fill="white"
              fontFamily="system-ui, sans-serif"
            >
              {ultimoNome}
            </text>
            {eventos.slice(0, 2).map((ev, i) => (
              <text key={i} x={i === 0 ? -5 : 5} y="-6" fontSize="4" textAnchor="middle">
                {ICONES_EVENTO[ev.tipo]?.simbolo ?? '•'}
              </text>
            ))}
          </g>
        )
      })}
    </svg>
  )
}
