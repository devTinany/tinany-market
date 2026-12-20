import api from './api'
import type { Conta, DadosConta, NivelAcesso } from '@/types'

export async function listarContas() {
  const { data } = await api.get<Conta[]>('/usuarios')
  return data
}

export async function listarNiveis() {
  const { data } = await api.get<NivelAcesso[]>('/niveis-acesso')
  return data
}

export async function guardarConta(dados: DadosConta, id?: number) {
  if (id) await api.put(`/usuarios/${id}`, dados)
  else await api.post('/usuarios', dados)
}

export async function eliminarConta(id: number) {
  await api.delete(`/usuarios/${id}`)
}
