import { t } from '@/lib/idioma'
import api from './api'
import type { ConversaChat, MensagemChat, PessoaChat, ResultadoChat } from '@/types'

export async function listarChats() {
  const { data } = await api.get<ConversaChat[]>('/chat')
  // estes nomes sao do sistema, os outros foram escritos por alguem
  return data.map((c) => ({ ...c, nome: c.todos || c.nome === 'Conta eliminada' ? t(c.nome) : c.nome }))
}

export async function listarPessoas() {
  const { data } = await api.get<PessoaChat[]>('/chat/pessoas')
  return data
}

export async function pesquisarMensagens(termo: string) {
  const { data } = await api.get<ResultadoChat[]>('/chat/pesquisa', { params: { termo } })
  return data
}

export async function verMensagens(conversa: number, params: { antes?: number; desde?: number } = {}) {
  const { data } = await api.get<{ mensagens: MensagemChat[]; ha_mais: boolean }>(`/chat/${conversa}/mensagens`, { params })
  return data
}

export async function enviarMensagem(conversa: number, texto: string) {
  await api.post(`/chat/${conversa}/mensagens`, { texto })
}

export async function enviarAnexo(conversa: number, ficheiro: File) {
  await api.post(`/chat/${conversa}/anexos`, ficheiro, { params: { nome: ficheiro.name }, headers: { 'Content-Type': ficheiro.type } })
}

export async function buscarAnexo(mensagem: number) {
  const { data } = await api.get<Blob>(`/chat/anexos/${mensagem}`, { responseType: 'blob' })
  return data
}

export async function marcarChatLido(conversa: number, ate: number) {
  await api.put(`/chat/${conversa}/lidas`, { ate })
}

export async function limparConversa(conversa: number) {
  await api.delete(`/chat/${conversa}/mensagens`)
}

export async function abrirPessoal(usuario_id: number) {
  const { data } = await api.post<{ id: number }>('/chat/pessoal', { usuario_id })
  return data.id
}

export async function guardarEquipa(dados: { nome: string; membros: number[] }, id?: number) {
  if (!id) return (await api.post<{ id: number }>('/chat/equipas', dados)).data.id
  await api.put(`/chat/equipas/${id}`, dados)
  return id
}

export async function eliminarEquipa(id: number) {
  await api.delete(`/chat/equipas/${id}`)
}
