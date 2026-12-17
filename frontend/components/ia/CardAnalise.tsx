'use client'

import { useState } from 'react'
import type { AnaliseJogo } from '@/lib/ia'

interface Props {
  analise: AnaliseJogo
  nomeCasa?: string
  nomeFora?: string
  onFeedback?: (positivo: boolean) => void
}

/** Renderiza a análise estruturada: resumo, bullets, comparativo, probabilidades e rodapé */
export function CardAnalise({ analise, nomeCasa, nomeFora, onFeedback }: Props) {
  const [copiado, setCopiado] = useState(false)
  const [feedback, setFeedback] = useState<boolean | null>(null)
  const hora = new Date(analise.atualizado_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const prob = analise.probabilidades

  const copiar = async () => {
    const texto = `${analise.resumo}\n\nPontos-chave:\n${analise.pontos_chave.map((p) => `• ${p}`).join('\n')}`
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch { /* clipboard indisponível */ }
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-white/10 dark:bg-midnight-800">
      {/* Badge do momento */}
      <div className="mb-2 flex items-center gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
          analise.momento === 'ao_vivo' ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
          : analise.momento === 'pos_jogo' ? 'bg-gray-100 text-gray-600 dark:bg-midnight-700 dark:text-slate-300'
          : 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300'
        }`}>
          {analise.momento === 'pre_jogo' ? 'Pré-jogo' : analise.momento === 'ao_vivo' ? 'Ao vivo' : 'Pós-jogo'}
        </span>
        {analise.momento === 'ao_vivo' && <span className="h-2 w-2 animate-pulse-live rounded-full bg-signal" />}
      </div>

      <p className="text-sm leading-relaxed">{analise.resumo}</p>

      {analise.pontos_chave.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {analise.pontos_chave.map((p, i) => (
            <li key={i} className="flex gap-2 text-sm text-gray-700 dark:text-slate-300">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500" />
              {p}
            </li>
          ))}
        </ul>
      )}

      {(analise.melhor_casa.length > 0 || analise.melhor_fora.length > 0) && (
        <div className="mt-3 grid grid-cols-2 gap-3">
          {nomeCasa && analise.melhor_casa.length > 0 && (
            <div className="rounded-xl bg-primary-50 p-3 dark:bg-primary-950/40">
              <p className="text-xs font-bold text-primary-700 dark:text-primary-300">{nomeCasa} é melhor em</p>
              <ul className="mt-1 space-y-0.5 text-xs text-gray-700 dark:text-slate-300">
                {analise.melhor_casa.map((m, i) => <li key={i}>• {m}</li>)}
              </ul>
            </div>
          )}
          {nomeFora && analise.melhor_fora.length > 0 && (
            <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{nomeFora} é melhor em</p>
              <ul className="mt-1 space-y-0.5 text-xs text-gray-700 dark:text-slate-300">
                {analise.melhor_fora.map((m, i) => <li key={i}>• {m}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {prob && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-gray-500 dark:text-slate-400">
            Probabilidades estimadas <span className="font-normal">(confiança: {prob.confianca})</span>
          </p>
          <div className="space-y-1.5">
            {[
              { label: nomeCasa || 'Mandante', v: prob.vitoria_casa, cor: 'bg-primary-500' },
              { label: 'Empate', v: prob.empate, cor: 'bg-gray-400' },
              { label: nomeFora || 'Visitante', v: prob.vitoria_fora, cor: 'bg-emerald-500' },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <span className="w-20 truncate text-xs">{item.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-midnight-700">
                  <div className={`h-full rounded-full ${item.cor}`} style={{ width: `${Math.min(100, Math.max(0, item.v))}%` }} />
                </div>
                <span className="w-9 text-right text-xs font-semibold">{Math.round(item.v)}%</span>
              </div>
            ))}
          </div>
          {prob.fatores.length > 0 && (
            <p className="mt-2 text-[11px] text-gray-500 dark:text-slate-400">
              Fatores: {prob.fatores.join(' • ')}
            </p>
          )}
          <p className="mt-1 text-[10px] text-gray-400">Estimativa estatística — não é garantia nem recomendação de aposta.</p>
        </div>
      )}

      {/* Rodapé + ações */}
      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-white/10">
        <p className="text-[11px] text-gray-400">
          Baseado em: {analise.base_dados.join(', ') || 'dados limitados'} • {hora}
        </p>
        <div className="flex items-center gap-1">
          <button onClick={copiar} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-midnight-700" aria-label={copiado ? 'Copiado' : 'Copiar análise'} title="Copiar">
            {copiado ? '✓' : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
            )}
          </button>
          {onFeedback && (
            <>
              <button onClick={() => { setFeedback(true); onFeedback(true) }} className={`rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-midnight-700 ${feedback === true ? 'text-green-500' : 'text-gray-500'}`} aria-label="Análise útil">👍</button>
              <button onClick={() => { setFeedback(false); onFeedback(false) }} className={`rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-midnight-700 ${feedback === false ? 'text-red-500' : 'text-gray-500'}`} aria-label="Análise não útil">👎</button>
            </>
          )}
        </div>
      </div>
      <p className="mt-2 text-[10px] text-gray-400">Análise gerada por IA com base em dados estatísticos. Pode conter imprecisões.</p>
    </div>
  )
}
