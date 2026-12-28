'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import Cartao from '@/components/ui/Cartao'
import DinheiroRepor from '@/components/ui/DinheiroRepor'
import { contar, t } from '@/lib/idioma'
import { verPrevisao } from '@/services/produtos'
import type { PrevisaoProduto } from '@/types'

// os 5 produtos que acabam primeiro na proxima semana; "versao" sobe quando ha uma venda
export default function AcabaEmBreve({ versao }: { versao: number }) {
  const [produtos, setProdutos] = useState<PrevisaoProduto[] | null>(null)
  const [custo, setCusto] = useState(0)

  useEffect(() => {
    let ativo = true
    verPrevisao(7, true)
      .then((d) => {
        if (!ativo) return
        setProdutos(d.produtos.slice(0, 5))
        setCusto(d.produtos.reduce((soma, p) => soma + (p.custo_sugestao ?? 0), 0))
      })
      .catch(() => ativo && setProdutos((p) => p ?? []))
    return () => { ativo = false }
  }, [versao])

  if (!produtos) return null

  return (
    <Cartao>
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="font-bold text-gray-900">{t('Acaba em breve')}</h2>
        <Link href="/dashboard/produtos?ver=previsao" className="inline-flex items-center gap-1 text-sm font-medium text-dourado hover:underline">
          {t('Ver previsão')} <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
      <DinheiroRepor dias={7} valor={custo} />
      {produtos.length === 0 && <p className="py-6 text-sm text-center text-gray-500">{t('O stock chega para a próxima semana')}</p>}
      <ul className="divide-y divide-gray-300">
        {produtos.map((p) => {
          const dias = Math.floor(p.dias_restantes ?? 0)
          const cor = dias <= 3 ? 'text-red-700' : 'text-amber-700'
          return (
            <li key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 truncate">{p.nome}</p>
                <p className="text-xs text-gray-600">{t('Comprar {n}', { n: p.sugestao })} · {t('{n} em stock', { n: p.estoque })}</p>
              </div>
              <span className={`font-semibold whitespace-nowrap ${cor}`}>
                {p.estoque <= 0 ? t('Esgotado') : dias < 1 ? t('Hoje') : contar(dias, 'em {n} dia', 'em {n} dias')}
              </span>
            </li>
          )
        })}
      </ul>
    </Cartao>
  )
}
