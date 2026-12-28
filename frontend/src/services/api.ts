import axios from 'axios'
import { t, traduzirServidor } from '@/lib/idioma'
import { ErroLocal, marcarRede } from '@/lib/rede'

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000',
})

// enviar o token em cada pedido
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// sessao expirada volta ao login
api.interceptors.response.use(
  (resposta) => {
    marcarRede(true)
    return resposta
  },
  (erro) => {
    if (erro.response) marcarRede(true)
    else if (!axios.isCancel(erro)) marcarRede(false)
    if (erro.response?.status === 401 && erro.config?.url !== '/login') {
      localStorage.removeItem('token')
      localStorage.removeItem('usuario')
      // recarrega a pagina toda para nao ficar nada da sessao antiga
      window.location.assign(new URL('/', window.location.origin))
    }
    return Promise.reject(erro)
  }
)

export function mensagemErro(erro: unknown, padrao: string) {
  if (erro instanceof ErroLocal) return erro.message
  if (axios.isAxiosError(erro)) {
    if (!erro.response) return t('Sem ligação ao servidor.')
    const mensagem = traduzirServidor(erro.response.data?.mensagem)
    if (mensagem) return mensagem
  }
  return t(padrao)
}

export default api
