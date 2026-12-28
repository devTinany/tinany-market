'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ReceiptText, ShoppingCart, Wallet } from 'lucide-react'
import Botao from '@/components/ui/Botao'
import PainelLateral from '@/components/ui/PainelLateral'
import { useVendas } from '@/context/vendas'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { useTelemovel } from '@/lib/telemovel'
import PainelCarrinho from './PainelCarrinho'

const estilo = 'flex items-center max-md:justify-center max-md:min-h-12 gap-2 px-4 py-3 text-sm font-semibold rounded-lg bg-cizento hover:bg-cizento-escuro transition-colors'

// botoes do topo das paginas de venda
export default function AcoesVenda() {
  const { carrinho, caixa, pode } = useVendas()
  const telemovel = useTelemovel()
  const [aberto, setAberto] = useState(false)
  const unidades = carrinho.itens.reduce((acc, i) => acc + i.quantidade, 0)

  return (
    <div className="flex flex-wrap gap-3 max-md:grid max-md:grid-cols-2 max-md:gap-2 max-md:w-full max-md:mb-3">
      <Link href="/dashboard/vendas/faturas" className={estilo}><ReceiptText size={16} /> {t('Faturas')}</Link>
      <Link href="/dashboard/vendas/caixa" className={estilo}>
        <Wallet size={16} /> {t('Caixa')}
        {caixa !== undefined && (
          <span className={`px-2 py-0.5 text-xs rounded-full ${caixa ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-700'}`}>{caixa ? t('Aberto') : t('Fechado')}</span>
        )}
      </Link>
      {pode('vendas.criar') && !telemovel && (
        <Botao onClick={() => setAberto(true)} className="flex items-center gap-2">
          <ShoppingCart size={16} /> {t('Carrinho')} ({unidades}) {unidades > 0 && formatarKz(carrinho.total)}
        </Botao>
      )}
      {telemovel && unidades > 0 && (
        <button type="button" onClick={() => setAberto(true)} className="flex items-center gap-3 px-4 font-bold text-white solto left-3.5 right-3.5 h-14 rounded-[14px] bg-[#1a3c3a]">
          <ShoppingCart size={20} aria-hidden /> <span className="flex-1 text-left">{t('Ver carrinho')} ({unidades})</span> {formatarKz(carrinho.total)}
        </button>
      )}
      <PainelLateral aberto={aberto} titulo={t('Carrinho')} onFechar={() => setAberto(false)}>
        <PainelCarrinho />
      </PainelLateral>
    </div>
  )
}
