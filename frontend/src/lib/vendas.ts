import type { EstadoVenda, Metodo } from '@/types'
import { t } from './idioma'

export const nomesMetodo: Record<Metodo, string> = {
  dinheiro: 'Dinheiro',
  cartao: 'Cartão',
  multicaixa: 'Multicaixa Express',
  transferencia: 'Transferência',
}

export const estadosVenda: Record<EstadoVenda, { texto: string; cor: string }> = {
  pendente: { texto: 'Por pagar', cor: 'bg-amber-100 text-amber-800' },
  paga: { texto: 'Paga', cor: 'bg-green-100 text-green-800' },
  cancelada: { texto: 'Cancelada', cor: 'bg-red-100 text-red-700' },
}

// cada metodo tem sempre a mesma cor nos graficos
export const coresMetodo: Record<string, string> = {
  dinheiro: '#0f8060',
  cartao: '#b78d30',
  multicaixa: '#3b6fb6',
  transferencia: '#c2513f',
}

export function nomeMetodo(metodo: string) {
  return t(nomesMetodo[metodo as Metodo] ?? (metodo || 'Outro'))
}
