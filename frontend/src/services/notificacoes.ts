import api from './api'
import type { AlertaStock, Conversa, Mensagem, ResumoNotificacoes } from '@/types'

export async function buscarResumo() {
  const { data } = await api.get<ResumoNotificacoes>('/notificacoes/resumo')
  // o servidor pode ainda ser de uma versao sem validades
  return { ...data, validades: data.validades ?? 0 }
}

export async function listarAlertas() {
  const { data } = await api.get<AlertaStock[]>('/notificacoes/alertas')
  return data
}

export async function listarConversas() {
  const { data } = await api.get<{ ligado: boolean; conversas: Conversa[] }>('/mensagens')
  return data
}

export async function verConversa(telefone: string) {
  const { data } = await api.get<Mensagem[]>(`/mensagens/${telefone}`)
  return data
}

export async function marcarLidas(telefone: string, ate: number) {
  await api.put(`/mensagens/${telefone}/lidas`, { ate })
}
