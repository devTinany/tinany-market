'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Minus, Plus, Trash2 } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Foto from '@/components/ui/Foto'
import { useVendas } from '@/context/vendas'
import { formatarKz } from '@/lib/formatos'
import EscolherCliente from './EscolherCliente'

export default function PainelCarrinho() {
  const { carrinho, erro, adicionar, retirar, limpar, finalizar } = useVendas()
  const router = useRouter()
  const [ocupado, setOcupado] = useState(false)

  async function concluir() {
    setOcupado(true)
    const id = await finalizar()
    if (id) router.push(`/dashboard/vendas/faturas?venda=${id}`)
    else setOcupado(false)
  }

  if (carrinho.itens.length === 0) {
    return (
      <div className="space-y-4">
        <Alerta>{erro}</Alerta>
        <p className="text-sm text-gray-600">O carrinho está vazio. Escolhe uma categoria e toca nos produtos.</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ul className="divide-y divide-gray-300">
        {carrinho.itens.map((item) => (
          <li key={item.produto_id} className="flex items-center gap-3 py-3">
            <Foto imagem={item.imagem} tamanho={44} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{item.nome}</p>
              <p className="text-xs text-gray-600">{formatarKz(item.subtotal)}</p>
            </div>
            <button type="button" onClick={() => retirar(item.produto_id)} aria-label={`Menos um ${item.nome}`} className="p-2 rounded-lg bg-white hover:bg-gray-100"><Minus size={14} /></button>
            <span className="w-8 text-center text-sm font-semibold">{item.quantidade}</span>
            <button type="button" onClick={() => adicionar(item.produto_id)} disabled={item.quantidade >= item.estoque} aria-label={`Mais um ${item.nome}`} className="p-2 rounded-lg bg-dour text-white hover:bg-[#9a7420] disabled:opacity-50"><Plus size={14} /></button>
            <button type="button" onClick={() => retirar(item.produto_id, true)} aria-label={`Tirar ${item.nome}`} className="p-2 rounded-lg text-red-600 hover:bg-white"><Trash2 size={14} /></button>
          </li>
        ))}
      </ul>

      <EscolherCliente />

      {carrinho.desconto > 0 && (
        <p className="flex justify-between text-sm text-gray-700"><span>Desconto</span><span>{formatarKz(carrinho.desconto)}</span></p>
      )}
      <p className="flex justify-between text-lg font-bold text-gray-900"><span>Total</span><span>{formatarKz(carrinho.total)}</span></p>
      <Alerta>{erro}</Alerta>
      <div className="space-y-3">
        <Botao onClick={concluir} disabled={ocupado} className="w-full">Finalizar venda</Botao>
        <Botao variante="claro" onClick={limpar} disabled={ocupado} className="w-full">Limpar carrinho</Botao>
      </div>
    </div>
  )
}
