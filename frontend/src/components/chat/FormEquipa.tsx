'use client'

import { useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Confirmar from '@/components/ui/Confirmar'
import { mensagemErro } from '@/services/api'
import { eliminarEquipa, guardarEquipa } from '@/services/chat'
import type { ConversaChat } from '@/types'
import ListaPessoas from './ListaPessoas'

interface FormEquipaProps {
  equipa?: ConversaChat
  onGuardada: (id: number) => Promise<void>
  onEliminada?: () => void
}

export default function FormEquipa({ equipa, onGuardada, onEliminada }: FormEquipaProps) {
  const [nome, setNome] = useState(equipa?.nome ?? '')
  const [membros, setMembros] = useState(equipa?.membros.map((m) => m.id) ?? [])
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [eliminar, setEliminar] = useState(false)

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (membros.length === 0) return setErro('Escolhe pelo menos uma pessoa.')
    setErro('')
    setOcupado(true)
    try {
      await onGuardada(await guardarEquipa({ nome, membros }, equipa?.id))
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível guardar a equipa.'))
      setOcupado(false)
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={guardar} className="space-y-4">
        <Campo rotulo="Nome da equipa" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Balcão, Armazém..." maxLength={60} required />
        <ListaPessoas escolhidas={membros} onEscolher={(id) => setMembros(membros.includes(id) ? membros.filter((m) => m !== id) : [...membros, id])} />
        <Alerta>{erro}</Alerta>
        <Botao type="submit" disabled={ocupado} className="w-full">{ocupado ? 'A guardar...' : 'Guardar'}</Botao>
      </form>
      {equipa && onEliminada && (
        <>
          <Botao variante="claro" onClick={() => setEliminar(true)} className="w-full">Eliminar equipa</Botao>
          <Confirmar
            aberto={eliminar}
            titulo="Eliminar equipa"
            texto={`Eliminar "${equipa.nome}"? As mensagens e os ficheiros desaparecem para todos.`}
            onConfirmar={async () => { await eliminarEquipa(equipa.id); onEliminada() }}
            onFechar={() => setEliminar(false)}
          />
        </>
      )}
    </div>
  )
}
