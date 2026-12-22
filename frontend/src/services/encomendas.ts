import api from './api'
import { pedidoUnico } from './pedidoUnico'
import type { DadosEncomenda, DetalheEncomenda, EstadoEncomenda, PaginaEncomendas } from '@/types'

export async function listarEncomendas(filtros: { estado: string; pesquisa: string; pagina: number }) {
  const { data } = await api.get<PaginaEncomendas>('/encomendas', { params: filtros })
  return data
}

export async function buscarEncomenda(id: number) {
  const { data } = await api.get<DetalheEncomenda>(`/encomendas/${id}`)
  return data
}

// devolve o id da encomenda
export async function criarEncomenda(dados: DadosEncomenda, itens: unknown = null) {
  const { data } = await pedidoUnico('encomenda', { dados, itens }, (headers) => api.post<{ encomenda: { id: number } }>('/encomendas', dados, { headers }))
  return data.encomenda.id
}

export async function mudarEstado(id: number, estado: EstadoEncomenda, observacoes = '') {
  await api.put(`/encomendas/${id}/estado`, { estado, observacoes })
}

// devolve o id da venda criada
export async function entregarEncomenda(id: number) {
  const { data } = await api.post<{ venda: { venda_id: number } }>(`/encomendas/${id}/entregar`)
  return data.venda.venda_id
}
