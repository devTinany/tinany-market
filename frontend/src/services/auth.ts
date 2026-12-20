import { traduzirServidor } from '@/lib/idioma'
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

// termina a sessao no servidor; o token vai ja no pedido porque a seguir e apagado
export function sair() {
  const token = localStorage.getItem('token')
  if (token) {
    fetch(`${api.defaults.baseURL}/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, keepalive: true }).catch(() => {})
  }
}

// devolve a mensagem para mostrar
export async function pedirRecuperacao(email: string) {
  const { data } = await api.post<{ mensagem: string }>('/recuperar-senha', { email })
  return traduzirServidor(data.mensagem) ?? data.mensagem
}

export async function escolherNovaSenha(codigo: string, senha: string) {
  await api.post('/nova-senha', { codigo, senha })
}
