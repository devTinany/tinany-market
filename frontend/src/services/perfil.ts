import api from './api'
import type { DadosPerfil, Perfil, Preferencias, Sessao, Usuario } from '@/types'

export async function buscarPerfil() {
  const { data } = await api.get<Perfil>('/perfil')
  return data
}

export async function guardarPerfil(dados: DadosPerfil, senha_atual: string) {
  const { data } = await api.put<{ usuario: Usuario }>('/perfil', { ...dados, senha_atual })
  return data.usuario
}

export async function enviarFoto(ficheiro: File) {
  const { data } = await api.put<{ imagem: string }>('/perfil/imagem', ficheiro, { headers: { 'Content-Type': ficheiro.type } })
  return data.imagem
}

export async function removerFoto() {
  await api.delete('/perfil/imagem')
}

export async function guardarPreferencias(dados: Partial<Preferencias>) {
  const { data } = await api.put<Preferencias>('/perfil/preferencias', dados)
  return data
}

export async function mudarSenha(atual: string, nova: string) {
  await api.put('/perfil/senha', { atual, nova })
}

export async function listarSessoes() {
  const { data } = await api.get<Sessao[]>('/perfil/sessoes')
  return data
}

export async function terminarOutrasSessoes() {
  await api.delete('/perfil/sessoes')
}
