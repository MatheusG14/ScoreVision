// Analytics: eventos úteis sem dados pessoais sensíveis
import './self-shim'
import { getFirebaseAnalytics } from './client'
import { logEvent, type Analytics } from 'firebase/analytics'

let _analytics: Analytics | null = null

async function analytics(): Promise<Analytics | null> {
  if (_analytics) return _analytics
  _analytics = await getFirebaseAnalytics()
  return _analytics
}

export async function trackEvento(nome: string, params?: Record<string, unknown>) {
  try {
    const a = await analytics()
    if (a) logEvent(a, nome, params as Record<string, unknown>)
  } catch { /* analytics nunca quebra o app */ }
}

export const Eventos = {
  verJogo: (jogoId: string | number) => trackEvento('ver_jogo', { jogo_id: String(jogoId) }),
  favoritarTime: (timeId: string | number) => trackEvento('favoritar_time', { time_id: String(timeId) }),
  pedirAnaliseIA: (jogoId: string | number) => trackEvento('pedir_analise_ia', { jogo_id: String(jogoId) }),
  login: (metodo: string) => trackEvento('login', { metodo }),
} as const
