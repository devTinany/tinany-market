import Cartao from '@/components/ui/Cartao'
import { t } from '@/lib/idioma'
import type { PontoGrafico, TotalPagamento, TotaisVendas } from '@/types'
import GraficoPagamentos from './GraficoPagamentos'
import GraficoVendas from './GraficoVendas'

export function notaLucro({ lucro, vendas, vendas_com_custo }: TotaisVendas) {
  if (vendas === 0) return t('Sem vendas neste período')
  if (lucro === null) return t('Falta o preço de custo nos produtos vendidos')
  return t('Calculado em {n} de {total} vendas', { n: vendas_com_custo ?? 0, total: vendas })
}

// os dois graficos, iguais no dashboard e nos relatorios
export default function ResumoVendas({ grafico, pagamentos }: { grafico: PontoGrafico[]; pagamentos: TotalPagamento[] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3 [&>*]:min-w-0">
      <Cartao className="lg:col-span-2">
        <h2 className="mb-4 font-bold text-gray-900">{grafico[0]?.lucro === undefined ? t('Receita (Kz)') : t('Receita e lucro (Kz)')}</h2>
        <GraficoVendas pontos={grafico} />
      </Cartao>
      <Cartao>
        <h2 className="mb-4 font-bold text-gray-900">{t('Receita por pagamento')}</h2>
        <GraficoPagamentos pagamentos={pagamentos} />
      </Cartao>
    </div>
  )
}
