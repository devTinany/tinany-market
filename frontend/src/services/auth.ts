import api from './api'
import type { RespostaLogin } from '@/types'

export async function entrar(email: string, senha: string) {
  const { data } = await api.post<RespostaLogin>('/login', { email, senha })
  return data
}
