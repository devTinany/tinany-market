import api from './api'
import { pedidoUnico } from './pedidoUnico'
import type { Caixa, DetalheCaixa } from '@/types'

// null quando nao ha caixa aberto
export async function meuCaixa() {
  const { data } = await api.get<DetalheCaixa | null>('/caixa/meu')
  return data
}

export async function listarCaixas() {
  const { data } = await api.get<Caixa[]>('/caixa')
  return data
}

export async function buscarCaixa(id: number) {
  const { data } = await api.get<DetalheCaixa>(`/caixa/${id}`)
  return data
}

export async function abrirCaixa(valor_inicial: number, observacoes: string) {
  await api.post('/caixa/abrir', { valor_inicial, observacoes })
}

export async function fecharCaixa(id: number, valor_final: number, observacoes: string) {
  await api.post(`/caixa/${id}/fechar`, { valor_final, observacoes })
}

export async function moverCaixa(id: number, tipo: 'entrada' | 'saida', valor: number, descricao: string) {
  const corpo = { tipo, valor, descricao }
  await pedidoUnico(`movimento:${id}`, corpo, (headers) => api.post(`/caixa/${id}/movimento`, corpo, { headers }))
}
