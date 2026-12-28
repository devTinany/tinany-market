'use client'

import { useState } from 'react'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import Alerta from './Alerta'
import Botao from './Botao'
import Modal from './Modal'

interface ConfirmarProps {
  aberto: boolean
  titulo: string
  texto: string
  // o que diz o botao vermelho
  botao?: string
  onConfirmar: () => Promise<void>
  onFechar: () => void
}

export default function Confirmar({ aberto, titulo, texto, botao = t('Eliminar'), onConfirmar, onFechar }: ConfirmarProps) {
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  function fechar() {
    setErro('')
    onFechar()
  }

  async function confirmar() {
    setErro('')
    setOcupado(true)
    try {
      await onConfirmar()
      fechar()
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível eliminar.'))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Modal aberto={aberto} titulo={titulo} onFechar={fechar}>
      <div className="space-y-5">
        <p className="text-sm text-gray-700">{texto}</p>
        <Alerta>{erro}</Alerta>
        <div className="flex justify-end gap-3 max-md:*:flex-1">
          <Botao variante="secundario" onClick={fechar}>{t('Cancelar')}</Botao>
          <Botao variante="perigo" onClick={confirmar} disabled={ocupado}>{botao}</Botao>
        </div>
      </div>
    </Modal>
  )
}
