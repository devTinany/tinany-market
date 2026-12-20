import api from './api'
import type { DadosPromocao, Promocao } from '@/types'

export async function listarPromocoes() {
  const { data } = await api.get<Promocao[]>('/promocoes')
  return data
}

export async function guardarPromocao(dados: DadosPromocao, id?: number) {
  if (id) await api.put(`/promocoes/${id}`, dados)
  else await api.post('/promocoes', dados)
}

export async function ligarPromocao(id: number, ativa: boolean) {
  await api.put(`/promocoes/${id}/toggle`, { ativa })
}

export async function eliminarPromocao(id: number) {
  await api.delete(`/promocoes/${id}`)
}
