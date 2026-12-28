import api from './api'
import type { AVencer, DadosProduto, FiltrosProduto, LinhaProduto, MovimentoStock, PaginaProdutos, PrevisaoStock, Produto, Validade } from '@/types'

export async function listarProdutos() {
  const { data } = await api.get<Produto[]>('/produtos')
  return data
}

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

export async function moverStock(id: number, tipo: 'entrada' | 'saida' | 'ajuste', quantidade: number, motivo: string, validade?: string) {
  const corpo = tipo === 'ajuste' ? { quantidadeFinal: quantidade, motivo } : { quantidade, motivo, ...(validade && { validade }) }
  const { data } = await api.post<{ produto: { estoque: number } }>(`/produtos/${id}/${tipo}`, corpo)
  return data.produto.estoque
}

// as datas que um produto ainda tem na loja
export async function validadesProduto(id: number) {
  const { data } = await api.get<Validade[]>(`/produtos/${id}/validades`)
  return data
}

export async function marcarValidade(id: number, quantidade: number, validade: string) {
  await api.post(`/produtos/${id}/validades`, { quantidade, validade })
}

export async function retirarValidade({ id, produto_id }: Validade) {
  await api.post(`/produtos/${produto_id}/validades/${id}/retirar`)
}

export async function apagarValidade({ id, produto_id }: Validade) {
  await api.delete(`/produtos/${produto_id}/validades/${id}`)
}

export async function listarAVencer() {
  const { data } = await api.get<AVencer[]>('/produtos/validades')
  return data
}

// com experimentar so diz o que ia acontecer a cada linha
export async function importarProdutos(produtos: LinhaProduto[], experimentar: boolean) {
  const { data } = await api.post<{ linhas: { estado: 'novo' | 'mudar' | 'igual' | 'erro'; mensagem?: string }[] }>('/produtos/importar', { produtos, experimentar })
  return data.linhas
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
