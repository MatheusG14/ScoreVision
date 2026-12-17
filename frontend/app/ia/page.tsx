'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { perguntarIA, type RespostaIA, type ResultadoIA } from '@/lib/ia'
import { mockPartidasPorData } from '@/lib/mock/data'
import { USE_MOCK } from '@/lib/mock/data'
import { getMatchesByDate } from '@/lib/api'
import { categoriaStatus } from '@/lib/status'
import { cn } from '@/lib/utils'

const SUGESTOES = [
  'Resumo dos jogos de hoje',
  'Quem é o favorito na rodada?',
  'Principais destaques do campeonato',
  'Como está o jogo ao vivo agora?',
]

interface Mensagem {
  id: string
  papel: 'usuario' | 'ia'
  texto: string
  pontos?: string[]
  hora: string
  analisando?: boolean
  erro?: string
}

interface JogoResumo {
  id: number
  home_team_name?: string
  away_team_name?: string
  home_score?: number | null
  away_score?: number | null
  status: string
}

const CHAVE_HIST = 'sv_ia_historico'

export default function PaginaIA() {
  const [pergunta, setPergunta] = useState('')
  const [mensagens, setMensagens] = useState<Mensagem[]>([])
  const [carregando, setCarregando] = useState(false)
  const fimRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Histórico local
  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE_HIST)
      if (salvo) setMensagens(JSON.parse(salvo))
    } catch { /* noop */ }
  }, [])
  useEffect(() => {
    try { localStorage.setItem(CHAVE_HIST, JSON.stringify(mensagens.slice(-20))) } catch { /* noop */ }
  }, [mensagens])

  useEffect(() => { fimRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [mensagens])

  const hora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

  const enviar = useCallback(async (texto: string) => {
    const q = texto.trim()
    if (!q || carregando) return
    setPergunta('')
    const userMsg: Mensagem = { id: crypto.randomUUID(), papel: 'usuario', texto: q, hora: hora() }
    const iaMsg: Mensagem = { id: crypto.randomUUID(), papel: 'ia', texto: '', pontos: [], hora: hora(), analisando: true }
    setMensagens((m) => [...m, userMsg, iaMsg])
    setCarregando(true)

    const r: ResultadoIA<RespostaIA> = await perguntarIA(q)

    // "Streaming": revela o texto progressivamente para feedback visual
    const final = r.dados
    if (final) {
      let i = 0
      const tick = () => {
        i += 4
        setMensagens((m) => m.map((msg) =>
          msg.id === iaMsg.id ? { ...msg, texto: final.resposta.slice(0, i), pontos: final.pontos_chave } : msg
        ))
        if (i < final.resposta.length) setTimeout(tick, 12)
        else setMensagens((m) => m.map((msg) => msg.id === iaMsg.id ? { ...msg, analisando: false } : msg))
      }
      tick()
    } else {
      setMensagens((m) => m.map((msg) =>
        msg.id === iaMsg.id ? { ...msg, analisando: false, texto: 'Não consegui gerar uma resposta agora. Tente novamente.', erro: r.erro } : msg
      ))
    }
    setCarregando(false)
  }, [carregando])

  // Jogos do dia: mock ou API real
  const [jogosDia, setJogosDia] = useState<JogoResumo[]>([])
  useEffect(() => {
    if (USE_MOCK) { setJogosDia(mockPartidasPorData()); return }
    const hoje = new Date().toISOString().split('T')[0]
    getMatchesByDate(hoje).then((r) => setJogosDia(r.matches || [])).catch(() => setJogosDia([]))
  }, [])

  // Insights automáticos do dia
  const jogos = jogosDia
  const insights = jogos.slice(0, 3).map((j) => ({
    jogo: j,
    titulo: categoriaStatus(j.status) === 'ao_vivo' ? 'Jogo mais disputado' : 'Destaque do dia',
    texto: `${j.home_team_name} ${j.home_score ?? ''} x ${j.away_score ?? ''} ${j.away_team_name}`,
  }))

  return (
    <main className="mx-auto max-w-2xl px-4 pb-28 pt-4">
      <h1 className="text-xl font-bold">Análise por IA</h1>
      <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Pergunte sobre futebol. Respostas baseadas nos dados disponíveis.</p>

      {/* Insights automáticos */}
      {insights.length > 0 && (
        <section className="mt-4" aria-label="Insights do dia">
          <div className="flex gap-3 overflow-x-auto pb-2">
            {insights.map((ins, i) => {
              const j = ins.jogo
              return (
                <Link
                  key={i}
                  href={`/jogo/${j.id}`}
                  className="min-w-[220px] rounded-2xl border border-gray-200 bg-white p-3 transition-shadow hover:shadow-md dark:border-white/10 dark:bg-midnight-800"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-600 dark:text-primary-400">{ins.titulo}</p>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">{j.home_team_name}</span>
                    <span className="rounded-lg bg-gray-100 px-2 py-0.5 text-xs font-bold dark:bg-midnight-700">
                      {j.home_score ?? '–'} x {j.away_score ?? '–'}
                    </span>
                    <span className="truncate text-right text-sm font-medium">{j.away_team_name}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Chat */}
      <section className="mt-4 space-y-3" aria-live="polite" aria-label="Conversa com a IA">
        {mensagens.length === 0 && (
          <div className="rounded-2xl border border-dashed border-gray-300 p-6 text-center dark:border-white/10">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Pergunte algo como <em>"Resumo dos jogos de hoje"</em> ou <em>"Quem está ao vivo agora?"</em>
            </p>
          </div>
        )}

        {mensagens.map((m) => (
          <div key={m.id} className={cn('flex', m.papel === 'usuario' ? 'justify-end' : 'justify-start')}>
            <div className={cn(
              'max-w-[85%] rounded-2xl px-4 py-3 text-sm',
              m.papel === 'usuario'
                ? 'bg-primary-600 text-white'
                : 'border border-gray-200 bg-white dark:border-white/10 dark:bg-midnight-800'
            )}>
              {m.analisando ? (
                <div className="flex items-center gap-2 text-gray-500 dark:text-slate-400">
                  <span className="flex gap-1" aria-hidden="true">
                    {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary-500" style={{ animationDelay: `${i * 150}ms` }} />)}
                  </span>
                  Analisando...
                </div>
              ) : (
                <>
                  <p className="whitespace-pre-wrap leading-relaxed">{m.texto}</p>
                  {m.pontos && m.pontos.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {m.pontos.map((p, i) => (
                        <li key={i} className="flex gap-1.5 text-xs text-gray-600 dark:text-slate-400">
                          <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-primary-500" />{p}
                        </li>
                      ))}
                    </ul>
                  )}
                  {m.erro && <p className="mt-2 text-[11px] text-amber-600 dark:text-amber-400">{m.erro}</p>}
                </>
              )}
              <p className={cn('mt-1 text-right text-[10px]', m.papel === 'usuario' ? 'text-primary-100' : 'text-gray-400')}>{m.hora}</p>
            </div>
          </div>
        ))}
        <div ref={fimRef} />
      </section>

      {/* Sugestões */}
      {mensagens.length === 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGESTOES.map((s) => (
            <button
              key={s}
              onClick={() => enviar(s)}
              className="rounded-full border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-primary-400 hover:text-primary-600 dark:border-white/10 dark:text-slate-400"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => { e.preventDefault(); enviar(pergunta) }}
        className="fixed bottom-24 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
      >
        <div className="flex items-center gap-2 rounded-2xl border border-gray-300 bg-white p-2 shadow-lg dark:border-white/10 dark:bg-midnight-800">
          <input
            ref={inputRef}
            value={pergunta}
            onChange={(e) => setPergunta(e.target.value)}
            placeholder="Pergunte sobre futebol..."
            aria-label="Pergunte sobre futebol"
            className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none"
            maxLength={300}
          />
          <button
            type="submit"
            disabled={!pergunta.trim() || carregando}
            aria-label="Enviar pergunta"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-600 text-white transition-opacity disabled:opacity-40"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5"><path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" /></svg>
          </button>
        </div>
        <p className="mt-1 text-center text-[10px] text-gray-400">Análise gerada por IA. Pode conter imprecisões.</p>
      </form>
    </main>
  )
}
