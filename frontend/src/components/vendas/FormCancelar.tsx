'use client'

import { useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import { useVendas } from '@/context/vendas'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { cancelarVenda } from '@/services/vendas'
import type { DetalheVenda } from '@/types'

interface FormCancelarProps {
  venda: DetalheVenda
  onCancelada: () => void
}

export default function FormCancelar({ venda, onCancelada }: FormCancelarProps) {
  const { atualizarCaixa } = useVendas()
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const somar = (dinheiro: boolean) => venda.pagamentos
    .filter((p) => (p.metodo === 'dinheiro') === dinheiro)
    .reduce((acc, p) => acc + Number(p.valor_pago) - Number(p.troco), 0)
  const emDinheiro = somar(true)
  const outros = somar(false)

  async function cancelar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    try {
      await cancelarVenda(venda.id, motivo)
      await atualizarCaixa().catch(() => {})
      onCancelada()
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível cancelar a venda.'))
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={cancelar} className="space-y-4">
      <p className="text-sm text-gray-700">{t('Os produtos voltam ao stock. Uma venda cancelada não pode ser recuperada.')}</p>
      {emDinheiro > 0 && <p className="text-sm text-gray-700">{t('{valor} em dinheiro saem do teu caixa para devolver ao cliente.', { valor: formatarKz(emDinheiro) })}</p>}
      {outros > 0 && <p className="text-sm text-gray-700">{t('{valor} foram pagos sem dinheiro e têm de ser devolvidos por esse meio.', { valor: formatarKz(outros) })}</p>}
      <Campo rotulo={t('Motivo')} value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={255} required />
      <Alerta>{erro}</Alerta>
      <Botao type="submit" variante="perigo" disabled={ocupado} className="w-full">{t('Cancelar venda')}</Botao>
    </form>
  )
}
