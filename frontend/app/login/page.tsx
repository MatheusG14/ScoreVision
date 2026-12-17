'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  entrarComEmail, cadastrarComEmail, entrarComGoogle, entrarComoVisitante,
  recuperarSenha, traduzirErroAuth,
} from '@/lib/firebase/auth'
import { firebaseConfigurado } from '@/lib/firebase/client'
import { Eventos } from '@/lib/firebase/analytics'

export default function LoginPage() {
  const router = useRouter()
  const [modo, setModo] = useState<'entrar' | 'cadastrar' | 'recuperar'>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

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

  if (!firebaseConfigurado) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
        <h1 className="text-xl font-bold">Login indisponível</h1>
        <p className="mt-2 text-sm text-gray-500">
          O Firebase ainda não está configurado. Preencha as variáveis{' '}
          <code>NEXT_PUBLIC_FIREBASE_*</code> no <code>.env.local</code> (veja <code>.env.example</code>).
        </p>
        <Link href="/" className="mt-4 text-sm font-medium text-primary-600 hover:underline">Voltar ao início</Link>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-8">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-white/10 dark:bg-midnight-850">
        <h1 className="text-xl font-bold">
          {modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Criar conta' : 'Recuperar senha'}
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
          Sincronize favoritos e análises entre seus dispositivos.
        </p>

        {erro && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300" role="alert">{erro}</p>}
        {ok && <p className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950/40 dark:text-green-300" role="status">{ok}</p>}

        <form onSubmit={submit} className="mt-4 space-y-3">
          {modo === 'cadastrar' && (
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome completo"
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm dark:border-white/10 dark:bg-midnight-800" />
          )}
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="E-mail" autoComplete="email"
            className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm dark:border-white/10 dark:bg-midnight-800" />
          {modo !== 'recuperar' && (
            <input type="password" required minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)}
              placeholder="Senha" autoComplete={modo === 'cadastrar' ? 'new-password' : 'current-password'}
              className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm dark:border-white/10 dark:bg-midnight-800" />
          )}
          <button type="submit" disabled={loading}
            className="w-full rounded-xl bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">
            {loading ? 'Aguarde...' : modo === 'entrar' ? 'Entrar' : modo === 'cadastrar' ? 'Cadastrar' : 'Enviar link'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3 text-xs text-gray-400">
          <span className="h-px flex-1 bg-gray-200 dark:bg-midnight-700" />ou<span className="h-px flex-1 bg-gray-200 dark:bg-midnight-700" />
        </div>

        <button onClick={() => executar(async () => { await entrarComGoogle(); Eventos.login('google') })} disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-300 py-2.5 text-sm font-medium hover:bg-gray-50 dark:border-white/10 dark:hover:bg-midnight-800">
          <svg viewBox="0 0 24 24" className="h-4 w-4"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0012 23z"/><path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 010-4.2V7.06H2.18a11 11 0 000 9.88l3.66-2.84z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/></svg>
          Continuar com Google
        </button>

        <button onClick={() => executar(async () => { await entrarComoVisitante(); Eventos.login('anonimo') })} disabled={loading}
          className="mt-2 w-full rounded-xl border border-dashed border-gray-300 py-2 text-xs font-medium text-gray-500 hover:bg-gray-50 dark:border-white/10 dark:hover:bg-midnight-800">
          Continuar como visitante
        </button>

        <div className="mt-4 flex justify-between text-xs">
          {modo === 'entrar' ? (
            <>
              <button onClick={() => setModo('recuperar')} className="text-primary-600 hover:underline">Esqueci a senha</button>
              <button onClick={() => setModo('cadastrar')} className="text-primary-600 hover:underline">Criar conta</button>
            </>
          ) : (
            <button onClick={() => { setModo('entrar'); setErro(null); setOk(null) }} className="text-primary-600 hover:underline">← Voltar ao login</button>
          )}
        </div>
      </div>
    </main>
  )
}
