import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useGuardar } from '@/lib/guardar'
import { preferenciasPadrao } from '@/lib/sessao'
import { guardarPreferencias } from '@/services/perfil'
import type { Preferencias } from '@/types'

// so envia os campos da propria seccao
export function usePreferencias<C extends keyof Preferencias>(campos: readonly C[]) {
  const { usuario, atualizarUsuario } = useAuth()
  const [form, setForm] = useState(usuario?.preferencias ?? preferenciasPadrao)
  const estado = useGuardar()

  function mudar(dados: Partial<Pick<Preferencias, C>>) {
    estado.mudou()
    setForm({ ...form, ...dados })
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault()
    const dados = Object.fromEntries(campos.map((c) => [c, form[c]]))
    return estado.guardar(async () => atualizarUsuario({ preferencias: await guardarPreferencias(dados) }))
  }

  return { form, mudar, guardar, estado }
}
