'use client'

import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import type { PontoGrafico } from '@/types'
import { GraficoLinhas } from './GraficoVendas'

interface ReceitaMovelProps {
  receita: number
  nota?: string
  grafico: PontoGrafico[]
}

// a receita em grande com o grafico, no cimo do telemovel
export default function ReceitaMovel({ receita, nota, grafico }: ReceitaMovelProps) {
  return (
    <section className="p-4.5 text-white rounded-2xl entra bg-[#1a3c3a]">
      <p className="text-[13px] opacity-80">{t('Receita')}</p>
      <p className="mt-0.5 mb-1 text-[1.875rem] font-bold leading-tight tracking-tight">{formatarKz(receita)}</p>
      {nota && <p className="text-[13px] opacity-80">{nota}</p>}
      <div className="mt-4">
        {grafico.some((p) => p.vendas > 0)
          ? <GraficoLinhas pontos={grafico} fundoEscuro />
          : <p className="py-10 text-sm text-center opacity-80">{t('Sem vendas neste período')}</p>}
      </div>
    </section>
  )
}
