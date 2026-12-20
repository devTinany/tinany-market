import api from './api'
import type { Categoria } from '@/types'

export async function listarCategorias() {
  const { data } = await api.get<Categoria[]>('/categorias')
  return data
}

// devolve o id da categoria
export async function guardarCategoria(dados: { nome: string; descricao: string }, id?: number) {
  const { data } = id
    ? await api.put<{ id: number }>(`/categorias/${id}`, dados)
    : await api.post<{ id: number }>('/categorias', dados)
  return data.id
}

export async function eliminarCategoria(id: number) {
  await api.delete(`/categorias/${id}`)
}
