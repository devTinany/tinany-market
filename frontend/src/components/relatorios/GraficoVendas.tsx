'use client'

import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatarCurto, formatarKz } from '@/lib/formatos'
import { t, traduzirRotulo } from '@/lib/idioma'
import type { PontoGrafico } from '@/types'

// em cima do verde do telemovel as cores tem de ser mais claras
const normal = { receita: '#b78d30', lucro: '#0f8060', eixo: 'var(--color-gray-600)', linha: 'var(--color-linha)', fundo: 'var(--color-cizento)' }
const claras = { receita: '#e0b85c', lucro: '#7fdcb8', eixo: 'rgb(255 255 255 / .75)', linha: 'rgb(255 255 255 / .16)', fundo: '#1a3c3a' }

const eixo = (cor: string, linha: string) => ({ stroke: linha, fontSize: 11, tickLine: false, tick: { fill: cor } })
const caixa = { backgroundColor: 'var(--color-white)', border: '1px solid var(--color-gray-200)', borderRadius: 8, fontSize: 12 }
const texto = { color: 'var(--color-gray-900)' }

const rotulo = (ponto: PontoGrafico) => traduzirRotulo(ponto.rotulo)

export function GraficoLinhas({ pontos, fundoEscuro = false }: { pontos: PontoGrafico[]; fundoEscuro?: boolean }) {
  const cores = fundoEscuro ? claras : normal
  const comLucro = pontos[0]?.lucro !== undefined
  const eixos = eixo(cores.eixo, cores.linha)
  const largura = fundoEscuro ? 48 : 56

  return (
    <div className="space-y-4">
      {comLucro && (
        <div className={`flex gap-5 text-xs ${fundoEscuro ? '' : 'text-gray-700'}`}>
          <span className="flex items-center gap-2"><span className="w-4 h-0.5" style={{ background: cores.receita }} /> {t('Receita')}</span>
          <span className="flex items-center gap-2"><span className="w-4 h-0.5" style={{ background: cores.lucro }} /> {t('Lucro')}</span>
        </div>
      )}
      <ResponsiveContainer width="100%" height={fundoEscuro ? 170 : 240}>
        <ComposedChart data={pontos} syncId="vendas" margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={cores.linha} />
          <XAxis dataKey={rotulo} {...eixos} minTickGap={16} />
          <YAxis {...eixos} axisLine={false} width={largura} tickCount={fundoEscuro ? 3 : 5} tickFormatter={formatarCurto} />
          <Tooltip contentStyle={caixa} labelStyle={texto} itemStyle={texto} formatter={(valor, nome) => [formatarKz(Number(valor)), nome]} />
          <Area type="linear" dataKey="receita" name={t('Receita')} stroke={cores.receita} strokeWidth={2} fill={cores.receita} fillOpacity={fundoEscuro ? 0.18 : 0.12} activeDot={{ r: 5, stroke: cores.fundo, strokeWidth: 2 }} />
          {comLucro && <Line type="linear" dataKey="lucro" name={t('Lucro')} stroke={cores.lucro} strokeWidth={2} dot={fundoEscuro ? false : { r: 2, fill: cores.lucro }} activeDot={{ r: 5, stroke: cores.fundo, strokeWidth: 2 }} />}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}

export function GraficoNumero({ pontos, altura = 110 }: { pontos: PontoGrafico[]; altura?: number }) {
  const eixos = eixo(normal.eixo, normal.linha)
  return (
    <ResponsiveContainer width="100%" height={altura}>
      <BarChart data={pontos} syncId="vendas" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--color-linha)" />
        <XAxis dataKey={rotulo} {...eixos} minTickGap={16} />
        <YAxis {...eixos} axisLine={false} width={altura > 110 ? 32 : 56} allowDecimals={false} tickCount={3} />
        <Tooltip contentStyle={caixa} labelStyle={texto} itemStyle={texto} cursor={{ fill: 'var(--color-cizento-escuro)' }} formatter={(valor) => [String(valor), t('Vendas')]} />
        <Bar dataKey="vendas" name={t('Vendas')} fill="var(--color-barra)" maxBarSize={24} radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export const SemVendas = () => <p className="flex items-center justify-center text-sm text-gray-600 h-32 md:h-72">{t('Sem vendas neste período')}</p>

// o dinheiro e o numero de vendas tem escalas diferentes, por isso sao dois graficos
export default function GraficoVendas({ pontos }: { pontos: PontoGrafico[] }) {
  if (!pontos.some((p) => p.vendas > 0)) return <SemVendas />
  return (
    <div className="space-y-4">
      <GraficoLinhas pontos={pontos} />
      <div>
        <h3 className="mb-2 text-xs font-medium text-gray-600">{t('Número de vendas')}</h3>
        <GraficoNumero pontos={pontos} />
      </div>
    </div>
  )
}
