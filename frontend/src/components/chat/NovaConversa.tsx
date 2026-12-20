'use client'

import { useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import { useAuth } from '@/context/AuthContext'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { abrirPessoal } from '@/services/chat'
import FormEquipa from './FormEquipa'
import ListaPessoas from './ListaPessoas'

export default function NovaConversa({ onCriada }: { onCriada: (id: number) => Promise<void> }) {
  const { usuario } = useAuth()
  const [equipa, setEquipa] = useState(false)
  const [erro, setErro] = useState('')

  async function falarCom(id: number) {
    setErro('')
    try {
      await onCriada(await abrirPessoal(id))
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível abrir a conversa.'))
    }
  }

  if (equipa) return <FormEquipa onGuardada={onCriada} />
  return (
    <div className="space-y-4">
      {usuario?.tipo === 'admin' && <Botao onClick={() => setEquipa(true)} className="w-full">{t('Criar equipa')}</Botao>}
      <Alerta>{erro}</Alerta>
      <ListaPessoas onEscolher={falarCom} />
    </div>
  )
}
