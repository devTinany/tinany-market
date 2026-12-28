'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useAoVivo } from '@/lib/aoVivo'
import { buscarResumo } from '@/services/notificacoes'
import type { ResumoNotificacoes } from '@/types'

interface NotificacoesContextType extends ResumoNotificacoes {
  total: number
  aTocar: boolean
  atualizar: () => Promise<void>
}

const NotificacoesContext = createContext<NotificacoesContextType | undefined>(undefined)

export function NotificacoesProvider({ children }: { children: ReactNode }) {
  const { usuario } = useAuth()
  const pathname = usePathname()
  const [resumo, setResumo] = useState<ResumoNotificacoes>({ stock: 0, validades: 0, mensagens: 0, chat: 0 })
  const [aTocar, setATocar] = useState(false)
  const anterior = useRef(0)

  const sinoToca = usuario?.preferencias.sino_toca ?? true
  const tocar = useCallback(() => {
    if (!sinoToca) return
    setATocar(true)
    setTimeout(() => setATocar(false), 2500)
  }, [sinoToca])

  const atualizar = useCallback(async () => {
    try {
      const novo = await buscarResumo()
      const total = novo.stock + novo.validades + novo.mensagens + novo.chat
      if (total > anterior.current) tocar()
      anterior.current = total
      setResumo(novo)
    } catch {
      // fica com os numeros que ja tinha
    }
  }, [tocar])

  // o stock baixo aparece no sino logo a seguir a uma venda
  useAoVivo(['stock'], atualizar, !!usuario)

  // ao mudar de pagina, ao voltar ao separador e a cada 30 segundos
  useEffect(() => {
    if (!usuario) return
    const verificar = () => { if (!document.hidden) atualizar() }
    const inicio = setTimeout(verificar, 0)
    const intervalo = setInterval(verificar, 30 * 1000)
    document.addEventListener('visibilitychange', verificar)
    return () => {
      clearTimeout(inicio)
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', verificar)
    }
  }, [usuario, pathname, atualizar])

  const total = usuario ? resumo.stock + resumo.validades + resumo.mensagens + resumo.chat : 0
  const vermelho = total > 0

  // enquanto houver avisos o sino toca a cada minuto
  useEffect(() => {
    if (!vermelho) return
    const intervalo = setInterval(tocar, 60 * 1000)
    return () => clearInterval(intervalo)
  }, [vermelho, tocar])

  return (
    <NotificacoesContext.Provider value={{ ...resumo, total, aTocar, atualizar }}>
      {children}
    </NotificacoesContext.Provider>
  )
}

export function useNotificacoes() {
  const context = useContext(NotificacoesContext)
  if (!context) throw new Error('useNotificacoes deve ser usado dentro de NotificacoesProvider')
  return context
}
