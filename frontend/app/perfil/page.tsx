'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/AuthProvider'
import { sair, excluirConta, atualizarNome, reenviarVerificacao, traduzirErroAuth } from '@/lib/firebase/auth'
import { obterPerfil, atualizarPerfil, type PerfilUsuario } from '@/lib/firebase/firestore'
import { migrarFavoritosParaNuvem } from '@/lib/firebase/favoritosSync'
import { lerFavoritosLocais } from '@/lib/favorites'
import { pedirPermissaoENotificar } from '@/lib/firebase/notificacoes'

export default function PaginaPerfil() {
  const router = useRouter()
  const { user, carregando, disponivel } = useAuth()
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null)
  const [nome, setNome] = useState('')
  const [timeCoracao, setTimeCoracao] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false)
  const [senhaExclusao, setSenhaExclusao] = useState('')

  useEffect(() => {
    if (!user) return
    obterPerfil(user.uid).then((p) => {
      setPerfil(p)
      setNome(p?.nome ?? user.displayName ?? '')
      setTimeCoracao(p?.timeDoCoracao ?? '')
    }).catch(() => {})
  }, [user])

  if (carregando) return <main className="mx-auto max-w-md px-4 py-8"><p className="text-sm text-muted">Carregando...</p></main>

  if (!disponivel) {
    return <main className="mx-auto max-w-md px-4 py-8 text-center"><p className="text-sm text-muted">Firebase não configurado.</p><Link href="/login" className="mt-2 inline-block text-brand-deep">Ir para login</Link></main>
  }

  if (!user) {
    return <main className="mx-auto max-w-md px-4 py-8 text-center">
      <h1 className="text-xl font-bold">Perfil</h1>
      <p className="mt-2 text-sm text-muted">Entre para sincronizar favoritos e gerenciar sua conta.</p>
      <Link href="/login" className="mt-4 inline-block rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white">Entrar</Link>
    </main>
  }

  const salvar = async () => {
    setErro(null); setMsg(null)
    try {
      await Promise.all([
        atualizarNome(user, nome),
        atualizarPerfil(user.uid, { nome: nome || undefined, timeDoCoracao: timeCoracao || undefined }),
      ])
      setMsg('Perfil atualizado.')
    } catch (e) { setErro(traduzirErroAuth(e)) }
  }

  const excluir = async () => {
    setErro(null)
    try {
      await excluirConta(user, senhaExclusao || undefined)
      // após deleteUser o onAuthStateChanged limpa a sessão
    } catch (e) { setErro(traduzirErroAuth(e)) }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <h1 className="text-2xl font-bold">Meu perfil</h1>
      {user.isAnonymous && (
        <p className="mt-2 rounded-lg bg-blue-50 p-3 text-xs text-blue-800 dark:bg-blue-950/40 dark:text-blue-200">
          Você está como <strong>visitante</strong>. Entre com e-mail ou Google para salvar seus dados na nuvem.
        </p>
      )}
      {user.email && !user.emailVerified && (
        <button onClick={() => reenviarVerificacao(user).then(() => setMsg('E-mail de verificação reenviado.'))}
          className="mt-2 text-xs font-medium text-amber-600 hover:underline">
          Verificar e-mail (não verificado) → reenviar
        </button>
      )}

      <div className="mt-4 space-y-3">
        <div>
          <label className="text-xs font-semibold text-muted">E-mail</label>
          <p className="text-sm">{user.email ?? 'visitante (anônimo)'}</p>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted">Nome</label>
          <input value={nome} onChange={(e) => setNome(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base sm:text-sm dark:border-white/10 dark:bg-midnight-800" />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted">Time do coração</label>
          <input value={timeCoracao} onChange={(e) => setTimeCoracao(e.target.value)} placeholder="Ex.: Flamengo"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-base sm:text-sm dark:border-white/10 dark:bg-midnight-800" />
        </div>
        {msg && <p className="text-sm text-green-600">{msg}</p>}
        {erro && <p className="text-sm text-red-600" role="alert">{erro}</p>}
        <button onClick={salvar} className="w-full rounded-xl bg-primary-600 py-2.5 text-sm font-semibold text-white hover:bg-primary-700">Salvar</button>
        <button onClick={() => migrarFavoritosParaNuvem(lerFavoritosLocais()).then(() => setMsg('Favoritos enviados para a nuvem.'))}
          className="w-full rounded-xl border border-slate-300 py-2 text-xs font-medium dark:border-white/10">
          Sincronizar favoritos com a nuvem
        </button>
      </div>

      <div className="mt-8 border-t border-line pt-4 dark:border-white/10">
        {!confirmandoExclusao ? (
          <button onClick={() => setConfirmandoExclusao(true)} className="text-xs font-medium text-red-600 hover:underline">
            Excluir minha conta e dados (LGPD)
          </button>
        ) : (
          <div className="space-y-2 rounded-xl border border-red-200 p-3 dark:border-red-900">
            <p className="text-xs text-red-700 dark:text-red-300">Isso remove seu perfil, favoritos e análises salvas. Não pode ser desfeito.</p>
            {!user.isAnonymous && (
              <input type="password" value={senhaExclusao} onChange={(e) => setSenhaExclusao(e.target.value)}
                placeholder="Senha atual (obrigatória)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base sm:text-sm dark:border-white/10 dark:bg-midnight-800" />
            )}
            <div className="flex gap-2">
              <button onClick={excluir} className="flex-1 rounded-lg bg-red-600 py-2 text-xs font-semibold text-white">Confirmar exclusão</button>
              <button onClick={() => setConfirmandoExclusao(false)} className="flex-1 rounded-lg border border-slate-300 py-2 text-xs dark:border-white/10">Cancelar</button>
            </div>
          </div>
        )}
        <button onClick={async () => {
          const r = await pedirPermissaoENotificar()
          setMsg(r === 'ok' ? 'Notificações ativadas!' : r === 'negado' ? 'Notificações bloqueadas no navegador.' : 'Notificações indisponíveis.')
        }} className="w-full rounded-xl border border-slate-300 py-2 text-xs font-medium dark:border-white/10">
          Ativar notificações push
        </button>
        <button onClick={() => sair().then(() => router.push('/'))} className="mt-3 w-full rounded-xl border border-slate-300 py-2.5 text-sm font-medium dark:border-white/10">
          Sair da conta
        </button>
      </div>
    </main>
  )
}
