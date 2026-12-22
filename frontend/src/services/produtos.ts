import api from './api'
import type { DadosProduto, FiltrosProduto, MovimentoStock, PaginaProdutos, PrevisaoStock } from '@/types'

export async function pesquisarProdutos(filtros: FiltrosProduto) {
  const { data } = await api.get<PaginaProdutos>('/produtos/pesquisar', { params: filtros })
  return data
}

// devolve o id do produto
export async function guardarProduto(dados: DadosProduto, id?: number) {
  if (id) {
    await api.put(`/produtos/${id}`, dados)
    return id
  }
  const { data } = await api.post<{ produto: { id: number } }>('/produtos', dados)
  return data.produto.id
}

export async function eliminarProduto(id: number) {
  await api.delete(`/produtos/${id}`)
}

export async function moverStock(id: number, tipo: 'entrada' | 'saida' | 'ajuste', quantidade: number, motivo: string) {
  const corpo = tipo === 'ajuste' ? { quantidadeFinal: quantidade, motivo } : { quantidade, motivo }
  const { data } = await api.post<{ produto: { estoque: number } }>(`/produtos/${id}/${tipo}`, corpo)
  return data.produto.estoque
}

export async function historicoProduto(id: number) {
  const { data } = await api.get<MovimentoStock[]>(`/produtos/${id}/historico`)
  return data
}

// quando acaba cada produto e quanto comprar
export async function verPrevisao(cobertura: number, soComprar: boolean) {
  const { data } = await api.get<PrevisaoStock>('/produtos/previsao', { params: { cobertura, ...(soComprar && { so: 'comprar' }) } })
  return data
}
