import api from './api'
import type { RelatorioStock, RelatorioVendas } from '@/types'

export async function relatorioVendas(inicio: string, fim: string) {
  const { data } = await api.get<RelatorioVendas>('/relatorios/vendas', { params: { inicio, fim } })
  return data
}

export async function relatorioStock() {
  const { data } = await api.get<RelatorioStock>('/relatorios/stock')
  return data
}
