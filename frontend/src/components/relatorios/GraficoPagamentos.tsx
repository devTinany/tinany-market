'use client'

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { formatarKz } from '@/lib/formatos'
import { coresMetodo, nomeMetodo } from '@/lib/vendas'
import type { TotalPagamento } from '@/types'

export default function GraficoPagamentos({ pagamentos }: { pagamentos: TotalPagamento[] }) {
  const total = pagamentos.reduce((acc, p) => acc + p.total, 0)
  if (total === 0) return <p className="flex items-center justify-center text-sm text-gray-600 h-72">Sem vendas neste período</p>

  return (
    <div className="space-y-4">
      <ResponsiveContainer width="100%" height={190}>
        <PieChart>
          <Pie data={pagamentos} dataKey="total" nameKey="metodo" innerRadius={52} outerRadius={85} stroke="#dae1dc" strokeWidth={2}>
            {pagamentos.map((p) => <Cell key={p.metodo} fill={coresMetodo[p.metodo] ?? '#6b7280'} />)}
          </Pie>
          <Tooltip contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, fontSize: 12 }} itemStyle={{ color: '#111827' }} formatter={(valor, nome) => [formatarKz(Number(valor)), nomeMetodo(String(nome))]} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="space-y-2 text-sm">
        {pagamentos.map((p) => (
          <li key={p.metodo} className="flex items-center gap-2 text-gray-900">
            <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: coresMetodo[p.metodo] ?? '#6b7280' }} />
            <span className="flex-1 min-w-0">{nomeMetodo(p.metodo)}</span>
            <span className="font-semibold whitespace-nowrap">{formatarKz(p.total)}</span>
            <span className="w-10 text-xs text-right text-gray-600">{Math.round((p.total / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
