import type { EstadoVenda, Metodo } from '@/types'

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
