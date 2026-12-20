'use client'

import { createContext, useContext, useMemo, useSyncExternalStore, ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { entrar } from '@/services/auth'
import type { Usuario } from '@/types'

interface AuthContextType {
  usuario: Usuario | null
  carregando: boolean
  login: (email: string, senha: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const ouvintes = new Set<() => void>()
const avisar = () => ouvintes.forEach((ouvinte) => ouvinte())

function subscrever(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  window.addEventListener('storage', ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
    window.removeEventListener('storage', ouvinte)
  }
}

const lerSessao = () => (localStorage.getItem('token') ? localStorage.getItem('usuario') : null)

function lerUsuario(texto: string | null | undefined): Usuario | null {
  if (!texto) return null
  try {
    return JSON.parse(texto)
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  // no servidor ainda nao se sabe se ha sessao
  const sessao = useSyncExternalStore(subscrever, lerSessao, () => undefined)
  const usuario = useMemo(() => lerUsuario(sessao), [sessao])

  async function login(email: string, senha: string) {
    const dados = await entrar(email, senha)
    localStorage.setItem('token', dados.token)
    localStorage.setItem('usuario', JSON.stringify(dados.usuario))
    avisar()
  }

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
    avisar()
    router.push('/')
  }

  return (
    <AuthContext.Provider value={{ usuario, carregando: sessao === undefined, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider')
  }
  return context
}
