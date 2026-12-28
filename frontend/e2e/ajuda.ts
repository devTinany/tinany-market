import { expect, request, type Page } from '@playwright/test'

export const SENHA = 'Senha123!'
export const API = 'http://localhost:3100'

export async function entrar(page: Page, email = 'admin@teste.ao') {
  const { usuario, token } = await sessao(email)
  await page.goto('/')
  await page.evaluate(([t, u]) => {
    localStorage.setItem('token', t)
    localStorage.setItem('usuario', u)
  }, [token, JSON.stringify(usuario)])
}

async function sessao(email: string) {
  const api = await request.newContext()
  const res = await api.post(`${API}/login`, { data: { email, senha: SENHA } })
  expect(res.ok()).toBe(true)
  const dados = await res.json()
  await api.dispose()
  return dados as { usuario: object; token: string }
}

// api ja com a conta, para preparar e conferir dados
export async function daApi(email = 'admin@teste.ao') {
  const { token } = await sessao(email)
  return request.newContext({ baseURL: API, extraHTTPHeaders: { Authorization: `Bearer ${token}` } })
}

export async function novoProduto(dados: { nome: string; preco: number; estoque: number; codigo_barras?: string }) {
  const api = await daApi()
  const res = await api.post('/produtos', { data: dados })
  expect(res.ok()).toBe(true)
  const { produto } = await res.json()
  await api.dispose()
  return produto.id as number
}

export async function stock(id: number) {
  const api = await daApi()
  const lista: { id: number; estoque: number }[] = await (await api.get('/produtos')).json()
  await api.dispose()
  return lista.find((p) => p.id === id)?.estoque
}

export async function abrirCaixa(email?: string) {
  const api = await daApi(email)
  if (!await (await api.get('/caixa/meu')).json()) await api.post('/caixa/abrir', { data: { valor_inicial: 10000 } })
  await api.dispose()
}
