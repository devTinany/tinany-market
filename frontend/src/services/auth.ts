import api from './api'
import type { RespostaLogin } from '@/types'

export async function entrar(email: string, senha: string) {
  const { data } = await api.post<RespostaLogin>('/login', { email, senha })
  return data
}

export async function minhasPermissoes() {
  const { data } = await api.get<string[]>('/minhas-permissoes')
  return data
}
