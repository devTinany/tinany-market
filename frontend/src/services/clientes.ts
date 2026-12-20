import api from './api'
import type { Cliente, DadosCliente, PaginaClientes } from '@/types'

export async function pesquisarClientes(termo: string, pagina = 1, limite = 10) {
  const { data } = await api.get<PaginaClientes>('/clientes/pesquisar', { params: { termo, pagina, limite } })
  return data
}

export async function buscarCliente(id: number) {
  const { data } = await api.get<Cliente>(`/clientes/${id}`)
  return data
}

export async function guardarCliente(dados: DadosCliente, id?: number) {
  const { data } = id
    ? await api.put<{ cliente: Cliente }>(`/clientes/${id}`, dados)
    : await api.post<{ cliente: Cliente }>('/clientes', dados)
  return data.cliente
}

export async function eliminarCliente(id: number) {
  await api.delete(`/clientes/${id}`)
}
