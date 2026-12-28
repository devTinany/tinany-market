'use client'

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { useTelemovel } from '@/lib/telemovel'
import { coresMetodo, nomeMetodo } from '@/lib/vendas'
import type { TotalPagamento } from '@/types'

export default function GraficoPagamentos({ pagamentos }: { pagamentos: TotalPagamento[] }) {
  const telemovel = useTelemovel()
  const total = pagamentos.reduce((acc, p) => acc + p.total, 0)
  if (total === 0) return <p className="flex items-center justify-center text-sm text-gray-600 h-32 md:h-72">{t('Sem vendas neste período')}</p>

  return (
    <div className="space-y-4">
      <div className="relative">
      <ResponsiveContainer width="100%" height={190}>
        <PieChart>
          <Pie data={pagamentos} dataKey="total" nameKey="metodo" innerRadius={telemovel ? 66 : 52} outerRadius={telemovel ? 92 : 85} stroke={telemovel ? 'var(--color-white)' : 'var(--color-cizento)'} strokeWidth={2}>
            {pagamentos.map((p) => <Cell key={p.metodo} fill={coresMetodo[p.metodo] ?? 'var(--color-gray-500)'} />)}
          </Pie>
          <Tooltip contentStyle={{ backgroundColor: 'var(--color-white)', border: '1px solid var(--color-gray-200)', borderRadius: 8, fontSize: 12 }} itemStyle={{ color: 'var(--color-gray-900)' }} formatter={(valor, nome) => [formatarKz(Number(valor)), nomeMetodo(String(nome))]} />
        </PieChart>
      </ResponsiveContainer>
      {telemovel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-[13px] text-gray-600">{t('Total')}</span>
          <span className="font-bold text-gray-900">Kz {Math.round(total).toLocaleString('pt-PT', { useGrouping: 'always' })}</span>
        </div>
      )}
      </div>
      <ul className="space-y-2 text-sm">
        {pagamentos.map((p) => (
          <li key={p.metodo} className="flex items-center gap-2 text-gray-900">
            <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: coresMetodo[p.metodo] ?? 'var(--color-gray-500)' }} />
            <span className="flex-1 min-w-0">{nomeMetodo(p.metodo)}</span>
            <span className="font-semibold whitespace-nowrap">{formatarKz(p.total)}</span>
            <span className="w-10 text-xs text-right text-gray-600">{Math.round((p.total / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
