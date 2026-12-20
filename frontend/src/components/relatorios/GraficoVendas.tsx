'use client'

import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatarCurto, formatarKz } from '@/lib/formatos'
import { t, traduzirRotulo } from '@/lib/idioma'
import type { PontoGrafico } from '@/types'

const RECEITA = '#b78d30'
const LUCRO = '#0f8060'
const eixo = { stroke: 'var(--color-linha)', fontSize: 11, tickLine: false, tick: { fill: 'var(--color-gray-600)' } }
const caixa = { backgroundColor: 'var(--color-white)', border: '1px solid var(--color-gray-200)', borderRadius: 8, fontSize: 12 }
const texto = { color: 'var(--color-gray-900)' }

const rotulo = (ponto: PontoGrafico) => traduzirRotulo(ponto.rotulo)

// o dinheiro e o numero de vendas tem escalas diferentes, por isso sao dois graficos
export default function GraficoVendas({ pontos }: { pontos: PontoGrafico[] }) {
  if (!pontos.some((p) => p.vendas > 0)) {
    return <p className="flex items-center justify-center text-sm text-gray-600 h-72">{t('Sem vendas neste período')}</p>
  }
  const comLucro = pontos[0].lucro !== undefined

  return (
    <div className="space-y-4">
      {comLucro && (
        <div className="flex gap-5 text-xs text-gray-700">
          <span className="flex items-center gap-2"><span className="w-4 h-0.5" style={{ background: RECEITA }} /> {t('Receita')}</span>
          <span className="flex items-center gap-2"><span className="w-4 h-0.5" style={{ background: LUCRO }} /> {t('Lucro')}</span>
        </div>
      )}
      <ResponsiveContainer width="100%" height={240}>
        <ComposedChart data={pontos} syncId="vendas" margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--color-linha)" />
          <XAxis dataKey={rotulo} {...eixo} minTickGap={16} />
          <YAxis {...eixo} axisLine={false} width={56} tickFormatter={formatarCurto} />
          <Tooltip contentStyle={caixa} itemStyle={texto} formatter={(valor, nome) => [formatarKz(Number(valor)), nome]} />
          <Area type="linear" dataKey="receita" name={t('Receita')} stroke={RECEITA} strokeWidth={2} fill={RECEITA} fillOpacity={0.12} activeDot={{ r: 5, stroke: 'var(--color-cizento)', strokeWidth: 2 }} />
          {comLucro && <Line type="linear" dataKey="lucro" name={t('Lucro')} stroke={LUCRO} strokeWidth={2} dot={{ r: 2, fill: LUCRO }} activeDot={{ r: 5, stroke: 'var(--color-cizento)', strokeWidth: 2 }} />}
        </ComposedChart>
      </ResponsiveContainer>
      <div>
        <h3 className="mb-2 text-xs font-medium text-gray-600">{t('Número de vendas')}</h3>
        <ResponsiveContainer width="100%" height={110}>
          <BarChart data={pontos} syncId="vendas" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--color-linha)" />
            <XAxis dataKey={rotulo} {...eixo} minTickGap={16} />
            <YAxis {...eixo} axisLine={false} width={56} allowDecimals={false} tickCount={3} />
            <Tooltip contentStyle={caixa} itemStyle={texto} cursor={{ fill: 'var(--color-cizento-escuro)' }} formatter={(valor) => [String(valor), t('Vendas')]} />
            <Bar dataKey="vendas" name={t('Vendas')} fill="var(--color-barra)" maxBarSize={24} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
