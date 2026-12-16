'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { observarAuth, type User } from '@/lib/firebase/auth'
import { firebaseConfigurado } from '@/lib/firebase/client'
import { getAppCheck } from '@/lib/firebase/client'

interface AuthContexto {
  user: User | null
  carregando: boolean
  /** Firebase configurado e pronto para uso */
  disponivel: boolean
}

const AuthContext = createContext<AuthContexto>({ user: null, carregando: true, disponivel: false })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [carregando, setCarregando] = useState(firebaseConfigurado)

  useEffect(() => {
    if (!firebaseConfigurado) {
      setCarregando(false)
      return
    }
    // Inicializa App Check (silencioso se sem site key)
    getAppCheck()
    const unsub = observarAuth((u) => {
      setUser(u)
      setCarregando(false)
    })
    return unsub
  }, [])

  return (
    <AuthContext.Provider value={{ user, carregando, disponivel: firebaseConfigurado }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
