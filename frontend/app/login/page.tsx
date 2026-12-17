'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useTheme } from '@/components/ThemeProvider'
import {
  entrarComEmail, cadastrarComEmail, entrarComGoogle, entrarComoVisitante,
  recuperarSenha, traduzirErroAuth,
} from '@/lib/firebase/auth'
import { firebaseConfigurado } from '@/lib/firebase/client'
import { Eventos } from '@/lib/firebase/analytics'

export default function LoginPage() {
  const router = useRouter()
  const { theme } = useTheme()
  const [modo, setModo] = useState<'entrar' | 'cadastrar' | 'recuperar'>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [mostrarSenha, setMostrarSenha] = useState(false)

  const executar = async (fn: () => Promise<unknown>) => {
    setErro(null); setOk(null); setLoading(true)
    try {
      await fn()
      router.push('/')
    } catch (e) {
      setErro(traduzirErroAuth(e))
    } finally {
      setLoading(false)
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (modo === 'recuperar') {
      executar(async () => {
        await recuperarSenha(email)
        setOk('Enviamos um link de redefinição para seu e-mail.')
        setModo('entrar')
      })
      return
    }
    executar(async () => {
      if (modo === 'cadastrar') {
        await cadastrarComEmail(email, senha, nome)
        Eventos.login('email_cadastro')
      } else {
        await entrarComEmail(email, senha)
        Eventos.login('email')
      }
    })
  }

  const trocarModo = (m: 'entrar' | 'cadastrar' | 'recuperar') => {
    setModo(m); setErro(null); setOk(null)
  }

  const inputClass =
    'w-full min-h-[44px] rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/25 dark:border-white/10 dark:bg-white/[0.04] dark:text-white dark:placeholder:text-slate-500'

  if (!firebaseConfigurado) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <h1 className="text-xl font-bold">Login indisponível</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          O Firebase ainda não está configurado. Preencha as variáveis{' '}
          <code>NEXT_PUBLIC_FIREBASE_*</code> no <code>.env.local</code> (veja <code>.env.example</code>).
        </p>
        <Link href="/" className="mt-4 text-sm font-medium text-[#0284C7] hover:underline">Voltar ao início</Link>
      </main>
    )
  }

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] dark:bg-midnight-950">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl lg:grid-cols-2">
        {/* Coluna do formulário */}
        <div className="flex items-center justify-center px-4 py-10 sm:px-8 lg:py-14">
          <div className="w-full max-w-md">
            <Link href="/" className="inline-block" aria-label="ScoreVision — página inicial">
              <Image
                src={theme === 'dark' ? '/scorevision-horizontal-escura.svg' : '/scorevision-horizontal-clara.svg'}
                alt="ScoreVision"
                width={240}
                height={59}
                priority
                className="h-auto w-[240px] max-w-full"
              />
            </Link>

            <h1 className="mt-8 text-2xl font-bold tracking-tight text-[#0B2A4A] dark:text-white">
              {modo === 'entrar' ? 'Bem-vindo de volta' : modo === 'cadastrar' ? 'Criar sua conta' : 'Recuperar senha'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              {modo === 'recuperar'
                ? 'Informe seu e-mail para receber o link de redefinição.'
                : 'Sincronize favoritos e análises entre seus dispositivos.'}
            </p>

            {erro && (
              <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-300">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
                {erro}
              </p>
            )}
            {ok && (
              <p role="status" className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {ok}
              </p>
            )}

            <form onSubmit={submit} className="mt-6 space-y-4">
              {modo === 'cadastrar' && (
                <div>
                  <label htmlFor="nome" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Nome completo</label>
                  <div className="relative">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                    </svg>
                    <input id="nome" value={nome} onChange={(e) => setNome(e.target.value)}
                      placeholder="Seu nome" autoComplete="name" className={inputClass} />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">E-mail</label>
                <div className="relative">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                  <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com" autoComplete="email" className={inputClass} />
                </div>
              </div>

              {modo !== 'recuperar' && (
                <div>
                  <label htmlFor="senha" className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">Senha</label>
                  <div className="relative">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                    </svg>
                    <input id="senha" type={mostrarSenha ? 'text' : 'password'} required minLength={6}
                      value={senha} onChange={(e) => setSenha(e.target.value)}
                      placeholder={modo === 'cadastrar' ? 'Mínimo 6 caracteres' : 'Sua senha'}
                      autoComplete={modo === 'cadastrar' ? 'new-password' : 'current-password'}
                      className={`${inputClass} pr-11`} />
                    <button
                      type="button"
                      onClick={() => setMostrarSenha((v) => !v)}
                      aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-white/5 dark:hover:text-slate-200"
                    >
                      {mostrarSenha ? (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-[18px] w-[18px]" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-[18px] w-[18px]" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
              )}

              <button type="submit" disabled={loading}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#0B2A4A] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#12406b] focus:outline-none focus:ring-2 focus:ring-[#0284C7] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-primary-500 dark:hover:bg-primary-400 dark:focus:ring-primary-400">
                {loading ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Aguarde...
                  </>
                ) : modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Criar conta' : 'Enviar link de recuperação'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />ou<span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
            </div>

            <button onClick={() => executar(async () => { await entrarComGoogle(); Eventos.login('google') })} disabled={loading}
              className="flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 disabled:opacity-60 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200 dark:hover:bg-white/[0.08]">
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0012 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 010-4.2V7.06H2.18a11 11 0 000 9.88l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
              Continuar com Google
            </button>

            <button onClick={() => executar(async () => { await entrarComoVisitante(); Eventos.login('anonimo') })} disabled={loading}
              className="mt-2 min-h-[44px] w-full rounded-xl border border-dashed border-slate-300 px-4 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 disabled:opacity-60 dark:border-white/15 dark:text-slate-400 dark:hover:bg-white/[0.04]">
              Continuar como visitante
            </button>

            <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5 text-sm dark:border-white/10">
              {modo === 'entrar' ? (
                <>
                  <button onClick={() => trocarModo('recuperar')} className="font-medium text-[#0284C7] hover:underline focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 rounded">Esqueci a senha</button>
                  <button onClick={() => trocarModo('cadastrar')} className="font-medium text-[#0284C7] hover:underline focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 rounded">Criar conta</button>
                </>
              ) : (
                <button onClick={() => trocarModo('entrar')} className="font-medium text-[#0284C7] hover:underline focus:outline-none focus:ring-2 focus:ring-[#0284C7]/40 rounded">← Voltar ao login</button>
              )}
            </div>
          </div>
        </div>

        {/* Painel azul-marinho (desktop) */}
        <aside className="relative hidden overflow-hidden bg-[#0B2A4A] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
          {/* Linhas decorativas inspiradas na logo: arco, trajetória e alvo */}
          <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none">
            {/* Arco do olho */}
            <path d="M-80 420 C 140 180, 460 180, 680 420" stroke="rgba(255,255,255,0.10)" strokeWidth="1.5" />
            <path d="M-80 460 C 140 220, 460 220, 680 460" stroke="rgba(255,255,255,0.06)" strokeWidth="1" strokeDasharray="4 8" />
            {/* Trajetória do chute */}
            <path d="M60 700 C 220 560, 380 520, 540 300" stroke="rgba(56,189,248,0.35)" strokeWidth="2" strokeDasharray="2 10" strokeLinecap="round" />
            {/* Alvo */}
            <circle cx="540" cy="290" r="72" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" />
            <circle cx="540" cy="290" r="46" stroke="rgba(56,189,248,0.4)" strokeWidth="1.5" strokeDasharray="3 6" />
            <circle cx="540" cy="290" r="20" stroke="rgba(255,107,26,0.85)" strokeWidth="2" />
            <circle cx="540" cy="290" r="5" fill="#FF6B1A" />
            {/* Pontos de rede */}
            {Array.from({ length: 8 }).map((_, i) => (
              <circle key={i} cx={80 + i * 62} cy={740 - (i % 3) * 18} r="2" fill="rgba(255,255,255,0.15)" />
            ))}
          </svg>

          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-sky-300">
              <span className="h-1.5 w-1.5 rounded-full bg-signal" />
              Futebol ao vivo
            </span>
          </div>

          <div className="relative max-w-md">
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
              Cada partida,
              <br />
              <span className="text-sky-300">cada lance</span>,
              <br />
              analisados.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Acompanhe placares ao vivo, estatísticas avançadas e escalações —
              com insights de IA para você nunca perder o jogo.
            </p>
            <ul className="mt-8 space-y-3 text-sm text-slate-300">
              {[
                'Placar e eventos em tempo real',
                'xG, posse de bola e finalizações',
                'Análises pré, durante e pós-jogo',
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth={2.2} className="h-4 w-4 shrink-0" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                  </svg>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="relative text-xs text-slate-400">
            ScoreVision — a visão completa do futebol.
          </p>
        </aside>
      </div>
    </main>
  )
}
