import api from './api'
import type { PaginaAuditoria } from '@/types'

export async function verAuditoria(filtros: { tabela?: string; pagina?: number }) {
  const { data } = await api.get<PaginaAuditoria>('/auditoria', { params: { ...filtros, limite: 20 } })
  return data
}
