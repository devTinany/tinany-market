'use client'

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { idiomaAtual } from '@/lib/idioma'
import { lerUsuario } from '@/lib/sessao'
import { entrar, sair } from '@/services/auth'
import type { Usuario } from '@/types'

interface AuthContextType {
  usuario: Usuario | null
  carregando: boolean
  login: (email: string, senha: string) => Promise<void>
  logout: () => void
  // guarda o que mudou no perfil ou nas preferencias
  atualizarUsuario: (dados: Partial<Usuario>) => void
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  // no servidor ainda nao se sabe se ha sessao
  const sessao = useSyncExternalStore(subscrever, lerSessao, () => undefined)
  const usuario = useMemo(() => lerUsuario(sessao), [sessao])

  const idioma = usuario?.preferencias.idioma
  useEffect(() => {
    if (idioma) localStorage.setItem('idioma', idioma)
    document.documentElement.lang = idiomaAtual()
  }, [idioma])

  async function login(email: string, senha: string) {
    const dados = await entrar(email, senha)
    localStorage.setItem('token', dados.token)
    localStorage.setItem('usuario', JSON.stringify(dados.usuario))
    avisar()
  }

  function atualizarUsuario(dados: Partial<Usuario>) {
    const atual = lerUsuario(localStorage.getItem('usuario'))
    if (!atual) return
    localStorage.setItem('usuario', JSON.stringify({ ...atual, ...dados }))
    avisar()
  }

  function logout() {
    sair()
    localStorage.removeItem('token')
    localStorage.removeItem('usuario')
    avisar()
    router.push('/')
  }

  return (
    <AuthContext.Provider value={{ usuario, carregando: sessao === undefined, login, logout, atualizarUsuario }}>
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
