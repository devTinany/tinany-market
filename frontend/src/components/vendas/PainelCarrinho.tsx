'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Minus, Plus, Trash2 } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Foto from '@/components/ui/Foto'
import Modal from '@/components/ui/Modal'
import { useVendas } from '@/context/vendas'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { temRede, useRede } from '@/lib/rede'
import { useTelemovel } from '@/lib/telemovel'
import type { Carrinho } from '@/types'
import EscolherCliente from './EscolherCliente'
import FormCobrar from './FormCobrar'
import FormEncomenda from './FormEncomenda'
import VendaPaga from './VendaPaga'

export default function PainelCarrinho() {
  const { carrinho, cliente, erro, adicionar, retirar, limpar, finalizar, prepararSemRede, venderSemRede } = useVendas()
  const router = useRouter()
  const telemovel = useTelemovel()
  const rede = useRede()
  // sem internet cobra-se logo aqui
  const [aCobrar, setACobrar] = useState<Carrinho | null>(null)
  const [paga, setPaga] = useState<{ total: number; troco: number } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [encomenda, setEncomenda] = useState(false)

  async function concluir() {
    setOcupado(true)
    const id = temRede() ? await finalizar() : null
    if (id) router.push(`/dashboard/vendas/faturas?venda=${id}${telemovel ? '&cobrar=1' : ''}`)
    else {
      setOcupado(false)
      if (!temRede()) setACobrar(prepararSemRede())
    }
  }

  const janelaPaga = (
    <Modal aberto={paga !== null} titulo={t('Venda paga')} onFechar={() => setPaga(null)}>
      {paga && <VendaPaga total={String(paga.total)} troco={paga.troco} onNova={() => setPaga(null)} />}
    </Modal>
  )

  if (carrinho.itens.length === 0) {
    return (
      <div className="space-y-4">
        <Alerta>{erro}</Alerta>
        <p className="text-sm text-gray-600">{t('O carrinho está vazio. Escolhe uma categoria e toca nos produtos.')}</p>
        {janelaPaga}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <ul className="divide-y divide-gray-300">
        {carrinho.itens.map((item) => (
          <li key={item.produto_id} className="flex items-center gap-3 py-3 max-md:gap-1.5">
            <span className="max-md:hidden"><Foto imagem={item.imagem} tamanho={44} /></span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{item.nome}</p>
              <p className="text-xs text-gray-600">
                {item.desconto > 0 && <s className="mr-1.5">{formatarKz(item.subtotal)}</s>}
                {formatarKz(item.subtotal - item.desconto)}
              </p>
              {item.promocao && <p className="text-xs font-semibold text-dourado truncate">{item.promocao}</p>}
            </div>
            <button type="button" onClick={() => retirar(item.produto_id)} aria-label={t('Menos um {nome}', { nome: item.nome })} className="p-2 max-md:p-3 rounded-lg bg-white max-md:bg-cizento hover:bg-gray-100"><Minus size={14} /></button>
            <span className="w-8 text-center text-sm font-semibold">{item.quantidade}</span>
            <button type="button" onClick={() => adicionar(item.produto_id)} disabled={item.quantidade >= item.estoque} aria-label={t('Mais um {nome}', { nome: item.nome })} className="p-2 max-md:p-3 rounded-lg bg-dour text-white hover:bg-[#9a7420] disabled:opacity-50"><Plus size={14} /></button>
            <button type="button" onClick={() => retirar(item.produto_id, true)} aria-label={t('Tirar {nome}', { nome: item.nome })} className="p-2 max-md:p-3 rounded-lg text-red-600 hover:bg-white"><Trash2 size={14} /></button>
          </li>
        ))}
      </ul>

      {(rede || cliente) && <EscolherCliente />}

      {carrinho.desconto > 0 && (
        <p className="flex justify-between text-sm text-gray-700"><span>{t('Desconto')}{carrinho.promocao && ` (${carrinho.promocao})`}</span><span>{formatarKz(carrinho.desconto)}</span></p>
      )}
      <p className="flex justify-between text-lg font-bold text-gray-900"><span>{t('Total')}</span><span>{formatarKz(carrinho.total)}</span></p>
      <Alerta>{erro}</Alerta>
      <div className="space-y-3">
        <Botao onClick={concluir} disabled={ocupado} className="w-full">{t('Finalizar venda')}</Botao>
        {rede && <Botao variante="claro" onClick={() => setEncomenda(true)} disabled={ocupado} className="w-full">{t('Guardar como encomenda')}</Botao>}
        <Botao variante="claro" onClick={limpar} disabled={ocupado} className="w-full">{t('Limpar carrinho')}</Botao>
      </div>

      <Modal aberto={aCobrar !== null} titulo={t('Cobrar')} onFechar={() => setACobrar(null)}>
        {aCobrar && (
          <FormCobrar
            total={aCobrar.total.toFixed(2)}
            cobrar={async (pagamentos) => venderSemRede(aCobrar, pagamentos)}
            onCobrada={(troco) => { setPaga({ total: aCobrar.total, troco }); setACobrar(null) }}
          />
        )}
      </Modal>
      {janelaPaga}
      <Modal aberto={encomenda} titulo={t('Nova encomenda')} onFechar={() => setEncomenda(false)}>
        <FormEncomenda onCriada={(id) => router.push(`/dashboard/notificacoes?ver=Encomendas&encomenda=${id}`)} />
      </Modal>
    </div>
  )
}
