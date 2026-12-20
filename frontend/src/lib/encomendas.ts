import type { EstadoEncomenda } from '@/types'
import { t } from './idioma'

export const estadosEncomenda: Record<EstadoEncomenda, { texto: string; cor: string }> = {
  pendente: { texto: 'Pendente', cor: 'bg-amber-100 text-amber-800' },
  em_preparacao: { texto: 'Em preparação', cor: 'bg-blue-100 text-blue-800' },
  pronta: { texto: 'Pronta', cor: 'bg-green-100 text-green-800' },
  entregue: { texto: 'Entregue', cor: 'bg-gray-200 text-gray-800' },
  cancelada: { texto: 'Cancelada', cor: 'bg-red-100 text-red-700' },
}

// mensagem que vai escrita para o whatsapp
export function avisoEncomenda(nome: string, numero: string, estado: EstadoEncomenda) {
  const textos: Record<EstadoEncomenda, string> = {
    pendente: 'foi registada',
    em_preparacao: 'está a ser preparada',
    pronta: 'está pronta para entrega',
    entregue: 'foi entregue. Obrigado pela preferência',
    cancelada: 'foi cancelada',
  }
  return t(`Olá {nome}, a sua encomenda {numero} ${textos[estado]}.`, { nome, numero })
}
