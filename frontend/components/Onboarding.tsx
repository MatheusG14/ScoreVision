'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

const CHAVE = 'sv_onboarding_visto'

const PASSOS = [
  {
    titulo: 'Seus times em destaque',
    texto: 'Favorite clubes e eles aparecem primeiro em Partidas, com placar ao vivo e notificações.',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-14 w-14 text-primary-500">
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
      </svg>
    ),
  },
  {
    titulo: 'Análise por IA',
    texto: 'Pergunte sobre jogos, compare times e receba insights baseados nos dados reais da partida.',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-14 w-14 text-primary-500">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
      </svg>
    ),
  },
  {
    titulo: 'Tudo em 2 toques',
    texto: 'A barra inferior leva você a Partidas, Classificações, IA, Times e mais. Boa partida!',
    icone: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} className="h-14 w-14 text-primary-500">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.25V18a2.25 2.25 0 002.25 2.25h13.5A2.25 2.25 0 0021 18V8.25m-18 0V6a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 6v2.25m-18 0h18M12 12.75h.008v.008H12v-.008z" />
      </svg>
    ),
  },
]

/** Onboarding de 3 telas no primeiro acesso — pulável, salva em localStorage */
export function Onboarding() {
  const [passo, setPasso] = useState<number | null>(null)

  useEffect(() => {
    try {
      if (!localStorage.getItem(CHAVE)) setPasso(0)
    } catch { /* sem localStorage */ }
  }, [])

  if (passo === null) return null

  const fechar = () => {
    try { localStorage.setItem(CHAVE, '1') } catch { /* noop */ }
    setPasso(null)
  }

  const atual = PASSOS[passo]

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center" role="dialog" aria-modal="true" aria-label="Boas-vindas ao ScoreVision">
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 pb-8 dark:bg-midnight-850 sm:rounded-3xl" style={{ paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))' }}>
        <button
          onClick={fechar}
          className="absolute right-4 top-4 rounded-lg p-2 text-sm font-medium text-gray-500 hover:bg-gray-100 dark:hover:bg-midnight-800"
          aria-label="Pular introdução"
        >
          Pular
        </button>
        <div className="flex flex-col items-center text-center">
          {atual.icone}
          <h2 className="mt-4 text-xl font-bold">{atual.titulo}</h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-slate-400">{atual.texto}</p>
          <div className="mt-4 flex gap-1.5" aria-hidden="true">
            {PASSOS.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === passo ? 'w-6 bg-primary-500' : 'w-1.5 bg-gray-300 dark:bg-midnight-700'}`} />
            ))}
          </div>
          <div className="mt-6 flex w-full gap-3">
            {passo > 0 && (
              <button onClick={() => setPasso(passo - 1)} className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-semibold dark:border-white/10">
                Voltar
              </button>
            )}
            <button
              onClick={() => (passo < PASSOS.length - 1 ? setPasso(passo + 1) : fechar())}
              className="flex-1 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white hover:bg-primary-700"
            >
              {passo < PASSOS.length - 1 ? 'Próximo' : 'Começar'}
            </button>
          </div>
          {passo === 1 && (
            <Link href="/ia" onClick={fechar} className="mt-3 text-xs font-medium text-primary-600 hover:underline">
              Conhecer a IA agora →
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
