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

export async function pedirRecuperacao(email: string) {
  await api.post('/recuperar-senha', { email })
}

// troca o codigo do email por uma chave que serve para mudar a senha
export async function confirmarCodigo(email: string, codigo: string) {
  const { data } = await api.post<{ chave: string }>('/confirmar-codigo', { email, codigo })
  return data.chave
}

export async function escolherNovaSenha(chave: string, senha: string) {
  await api.post('/nova-senha', { codigo: chave, senha })
}
