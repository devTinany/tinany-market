import api from './api'
import type { EstatisticasDashboard, FuncionarioTop, Periodo, ProdutoTop, ResumoLoja } from '@/types'

async function buscar<T>(rota: string, periodo: Periodo) {
  const { data } = await api.get<{ data: T }>(`/api/dashboard/${rota}`, { params: { period: periodo } })
  return data.data
}

export const buscarEstatisticas = (p: Periodo) => buscar<EstatisticasDashboard>('stats', p)
export const buscarFuncionarios = (p: Periodo) => buscar<FuncionarioTop[]>('employees', p)
export const buscarMaisVendidos = (p: Periodo) => buscar<ProdutoTop[]>('trending-products', p)

export async function buscarResumo() {
  const { data } = await api.get<ResumoLoja>('/relatorios/dashboard')
  return data
}
