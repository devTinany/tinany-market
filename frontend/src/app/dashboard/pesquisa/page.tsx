'use client'

import { useState } from 'react'
import { Resultados, usePesquisa } from '@/components/dashboard/pesquisa'
import Topo from '@/components/layout/Topo'
import Campo from '@/components/ui/Campo'
import { t } from '@/lib/idioma'

export default function PesquisaPage() {
  const [texto, setTexto] = useState('')
  const { termo, resultado } = usePesquisa(texto)

  return (
    <div className="px-4 pb-4 md:p-6 md:max-w-md">
      <Topo titulo={t('Pesquisar')} voltar="/dashboard" />
      <div className="space-y-4">
        <Campo rotulo={t('Pesquisar produtos, clientes e vendas')} type="search" placeholder={t('Produto, cliente ou venda')} value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
        {!termo && <p className="py-8 text-center text-gray-600">{t('Pesquisar produtos, clientes e vendas')}</p>}
        {termo && resultado && (
          <div className="overflow-hidden bg-white border border-linha rounded-[14px]"><Resultados resultado={resultado} /></div>
        )}
      </div>
    </div>
  )
}
