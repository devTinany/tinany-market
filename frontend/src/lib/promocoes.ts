import type { EstadoPromocao, Promocao, TipoPromocao } from '@/types'
import { formatarKz } from './formatos'

export const tiposPromocao: Record<TipoPromocao, string> = {
  percentual: 'Percentagem',
  fixo: 'Valor por unidade',
  quantidade: 'Leva mais, paga menos',
  valor_minimo: 'Valor da compra',
}

export const estadosPromocao: Record<EstadoPromocao, { texto: string; cor: string }> = {
  ativa: { texto: 'Ativa', cor: 'bg-green-100 text-green-800' },
  agendada: { texto: 'Agendada', cor: 'bg-blue-100 text-blue-800' },
  desligada: { texto: 'Desligada', cor: 'bg-amber-100 text-amber-800' },
  terminada: { texto: 'Terminada', cor: 'bg-gray-200 text-gray-800' },
}

export function regraPromocao(p: Promocao) {
  if (p.tipo === 'percentual') return `${Number(p.valor_desconto).toLocaleString('pt-PT')}% de desconto`
  if (p.tipo === 'fixo') return `Menos ${formatarKz(p.valor_desconto)} por unidade`
  if (p.tipo === 'quantidade') return `Leva ${p.quantidade_minima + 1}, paga ${p.quantidade_minima}`
  return `Menos ${formatarKz(p.valor_desconto)} em compras a partir de ${formatarKz(p.valor_minimo_compra)}`
}
