'use client'

import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import { useVendas } from '@/context/vendas'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { devolverProdutos } from '@/services/vendas'
import type { DetalheVenda } from '@/types'

interface FormDevolverProps {
  venda: DetalheVenda
  onDevolvido: (resultado: { valor: number; dinheiro: number }) => void
}

const botao = 'p-3 rounded-lg bg-white max-md:bg-cizento hover:bg-gray-100 disabled:opacity-40'

// o cliente traz de volta so uma parte do que comprou
export default function FormDevolver({ venda, onDevolvido }: FormDevolverProps) {
  const { atualizarCaixa } = useVendas()
  const [quantidades, setQuantidades] = useState<Record<number, number>>({})
  const [estragado, setEstragado] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const itens = venda.itens.map((i) => ({ item_id: i.id, quantidade: quantidades[i.id] ?? 0 })).filter((i) => i.quantidade > 0)
  const tudo = venda.itens.every((i) => quantidades[i.id] === i.quantidade)

  async function devolver(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    try {
      const resultado = await devolverProdutos(venda.id, itens, motivo, !estragado)
      await atualizarCaixa().catch(() => {})
      onDevolvido(resultado)
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível registar a devolução.'))
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={devolver} className="space-y-4">
      <p className="text-sm text-gray-700">{t('Escolhe quantos de cada produto o cliente devolve.')}</p>
      <ul className="divide-y divide-gray-300">
        {venda.itens.map((item) => {
          const quantidade = quantidades[item.id] ?? 0
          const mudar = (n: number) => setQuantidades({ ...quantidades, [item.id]: n })
          return (
            <li key={item.id} className="flex items-center gap-2 py-2.5 text-sm text-gray-900">
              <div className="flex-1 min-w-0">
                <p className="font-medium break-words">{item.produto_nome}</p>
                <p className="text-xs text-gray-600">{t('Levou {n}', { n: item.quantidade })}, {formatarKz(item.subtotal)}</p>
              </div>
              <button type="button" onClick={() => mudar(quantidade - 1)} disabled={quantidade === 0} aria-label={t('Menos um {nome}', { nome: item.produto_nome })} className={botao}><Minus size={14} /></button>
              <span className="w-8 font-semibold text-center">{quantidade}</span>
              <button type="button" onClick={() => mudar(quantidade + 1)} disabled={quantidade === item.quantidade} aria-label={t('Mais um {nome}', { nome: item.produto_nome })} className={botao}><Plus size={14} /></button>
            </li>
          )
        })}
      </ul>
      <label className="flex items-center gap-3 text-sm text-gray-900">
        <input type="checkbox" checked={estragado} onChange={(e) => setEstragado(e.target.checked)} className="w-5 h-5 accent-dour" />
        {t('Está estragado, não volta ao stock')}
      </label>
      <Campo rotulo={t('Motivo')} value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={255} required />
      {tudo && <p className="text-sm text-gray-700">{t('Para devolver tudo, cancela a venda.')}</p>}
      <Alerta>{erro}</Alerta>
      <Botao type="submit" disabled={ocupado || itens.length === 0 || tudo} className="w-full">{t('Devolver produtos')}</Botao>
    </form>
  )
}
