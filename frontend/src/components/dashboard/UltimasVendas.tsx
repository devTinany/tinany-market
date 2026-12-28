'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ReceiptText } from 'lucide-react'
import Cartao from '@/components/ui/Cartao'
import LinhaMovel, { Figura } from '@/components/ui/LinhaMovel'
import Estado from '@/components/vendas/Estado'
import { formatarKz, formatarRecente } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { listarVendas } from '@/services/vendas'
import type { PaginaVendas } from '@/types'

// so no telemovel; "versao" sobe quando ha uma venda
export default function UltimasVendas({ versao }: { versao: number }) {
  const [vendas, setVendas] = useState<PaginaVendas['vendas'] | null>(null)

  useEffect(() => {
    let ativo = true
    listarVendas({ pesquisa: '', status: '', inicio: '', fim: '', pagina: 1, limite: 3 })
      .then((d) => ativo && setVendas(d.vendas))
      .catch(() => {})
    return () => { ativo = false }
  }, [versao])

  if (!vendas?.length) return null
  return (
    <Cartao>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-gray-900">{t('Últimas vendas')}</h2>
        <Link href="/dashboard/vendas/faturas" className="text-sm font-semibold text-dourado">{t('Ver todas')}</Link>
      </div>
      <ul className="divide-y divide-linha">
        {vendas.map((v) => (
          <li key={v.id}>
            <LinhaMovel
              figura={<Figura><ReceiptText size={20} /></Figura>}
              titulo={v.numero_venda}
              nota={`${v.cliente ?? t('Sem cliente')}, ${formatarRecente(v.data_venda)}`}
              valor={formatarKz(v.total)}
              porBaixo={<Estado estado={v.status} />}
              href={`/dashboard/vendas/faturas?venda=${v.id}`}
            />
          </li>
        ))}
      </ul>
    </Cartao>
  )
}
