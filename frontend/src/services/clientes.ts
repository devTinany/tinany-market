import api from './api'
import type { Cliente } from '@/types'

export async function listarClientes() {
  const { data } = await api.get<Cliente[]>('/clientes')
  return data
}
