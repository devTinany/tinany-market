import api from './api'
import type { Fornecedor } from '@/types'

export async function listarFornecedores() {
  const { data } = await api.get<Fornecedor[]>('/fornecedores')
  return data
}

export async function guardarFornecedor(dados: { nome: string; contacto: string; email: string }, id?: number) {
  if (id) await api.put(`/fornecedores/${id}`, dados)
  else await api.post('/fornecedores', dados)
}

export async function eliminarFornecedor(id: number) {
  await api.delete(`/fornecedores/${id}`)
}
