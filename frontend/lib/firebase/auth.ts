// ============================================
// ScoreVision - Serviço de Autenticação (Firebase Auth)
// E-mail/senha, Google, anônimo; erros em PT-BR;
// exclusão de conta com reautenticação (LGPD).
// ============================================

import './self-shim'
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signInAnonymously,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
  onAuthStateChanged,
  type User,
  type UserCredential,
} from 'firebase/auth'
import { getFirebaseAuth, firebaseConfigurado } from './client'

export type { User }

/** Traduz códigos auth/* para mensagens amigáveis em PT-BR */
export function traduzirErroAuth(erro: unknown): string {
  const codigo = (erro as { code?: string })?.code ?? ''
  const mapa: Record<string, string> = {
    'auth/invalid-email': 'E-mail inválido.',
    'auth/user-disabled': 'Esta conta foi desativada.',
    'auth/user-not-found': 'Não encontramos uma conta com este e-mail.',
    'auth/wrong-password': 'E-mail ou senha incorretos.',
    'auth/invalid-credential': 'E-mail ou senha incorretos.',
    'auth/email-already-in-use': 'Já existe uma conta com este e-mail.',
    'auth/weak-password': 'A senha é muito fraca (mínimo 6 caracteres).',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos.',
    'auth/network-request-failed': 'Falha de conexão. Verifique sua internet.',
    'auth/popup-closed-by-user': 'O login com Google foi cancelado.',
    'auth/popup-blocked': 'O navegador bloqueou a janela de login.',
    'auth/operation-not-allowed': 'Este método de login não está habilitado.',
    'auth/requires-recent-login': 'Confirme sua identidade para continuar.',
    'auth/missing-password': 'Informe a senha.',
    'auth/invalid-action-code': 'Link inválido ou expirado.',
  }
  return mapa[codigo] ?? 'Não foi possível concluir. Tente novamente.'
}

function auth() {
  if (!firebaseConfigurado) throw new Error('Firebase não configurado (verifique as NEXT_PUBLIC_FIREBASE_*).')
  return getFirebaseAuth()
}

export function observarAuth(callback: (user: User | null) => void) {
  if (!firebaseConfigurado) { callback(null); return () => {} }
  return onAuthStateChanged(getFirebaseAuth(), callback)
}

export async function entrarComEmail(email: string, senha: string): Promise<UserCredential> {
  return signInWithEmailAndPassword(auth(), email.trim(), senha)
}

export async function cadastrarComEmail(email: string, senha: string, nome: string): Promise<UserCredential> {
  const cred = await createUserWithEmailAndPassword(auth(), email.trim(), senha)
  if (nome.trim()) await updateProfile(cred.user, { displayName: nome.trim() })
  return cred
}

export async function entrarComGoogle(): Promise<UserCredential> {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  return signInWithPopup(auth(), provider)
}

/** Login anônimo (visitante) — pode ser convertido depois via linkWithCredential */
export async function entrarComoVisitante(): Promise<UserCredential> {
  return signInAnonymously(auth())
}

export async function sair(): Promise<void> {
  await signOut(auth())
}

export async function recuperarSenha(email: string): Promise<void> {
  await sendPasswordResetEmail(auth(), email.trim())
}

export async function reenviarVerificacao(user: User): Promise<void> {
  await sendEmailVerification(user)
}

/** Exclui a conta (LGPD) — exige reautenticação recente */
export async function excluirConta(user: User, senha?: string): Promise<void> {
  if (user.isAnonymous) {
    await deleteUser(user)
    return
  }
  if (user.providerData.some((p) => p.providerId === 'password') && !senha) {
    throw new Error('Informe sua senha para excluir a conta.')
  }
  if (senha && user.email) {
    const cred = EmailAuthProvider.credential(user.email, senha)
    await reauthenticateWithCredential(user, cred)
  }
  await deleteUser(user)
}

export async function atualizarNome(user: User, nome: string): Promise<void> {
  await updateProfile(user, { displayName: nome.trim() || null })
}
