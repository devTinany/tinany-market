'use client'

import { useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import { useVendas } from '@/context/vendas'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import EscolherCliente from './EscolherCliente'

export default function FormEncomenda({ onCriada }: { onCriada: (id: number) => void }) {
  const { carrinho, cliente, encomendar } = useVendas()
  const [previsao, setPrevisao] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [erro, setErro] = useState('')
  const [faltaCliente, setFaltaCliente] = useState(false)
  const [ocupado, setOcupado] = useState(false)

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (!cliente) return setFaltaCliente(true)
    setOcupado(true)
    try {
      onCriada(await encomendar({ cliente_id: cliente.id, data_previsao: previsao, observacoes }))
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível criar a encomenda.'))
      setOcupado(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-700">{t('Os preços de hoje ficam combinados. O stock só baixa na entrega.')}</p>
      <EscolherCliente opcional={false} />
      <form onSubmit={guardar} className="space-y-4">
        <Campo rotulo={t('Entrega prevista (opcional)')} type="datetime-local" value={previsao} onChange={(e) => setPrevisao(e.target.value)} />
        <Campo rotulo={t('Observações (opcional)')} value={observacoes} onChange={(e) => setObservacoes(e.target.value)} maxLength={500} />
        <p className="flex justify-between font-bold text-gray-900"><span>{t('Total')}</span><span>{formatarKz(carrinho.total)}</span></p>
        <Alerta>{erro || (faltaCliente && !cliente && t('Escolhe o cliente da encomenda.'))}</Alerta>
        <Botao type="submit" disabled={ocupado} className="w-full">{t('Criar encomenda')}</Botao>
      </form>
    </div>
  )
}
