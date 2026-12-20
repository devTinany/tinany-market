import api from './api'
import type { DadosDashboard, Periodo } from '@/types'

export async function buscarDashboard(periodo: Periodo) {
  const { data } = await api.get<DadosDashboard>('/api/dashboard', { params: { periodo } })
  return data
}
