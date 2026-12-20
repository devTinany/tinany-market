import axios from 'axios'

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
  (resposta) => resposta,
  (erro) => {
    if (erro.response?.status === 401 && erro.config?.url !== '/login') {
      localStorage.removeItem('token')
      localStorage.removeItem('usuario')
      window.location.assign('/')
    }
    return Promise.reject(erro)
  }
)

export function mensagemErro(erro: unknown, padrao: string) {
  if (axios.isAxiosError(erro)) {
    if (!erro.response) return 'Sem ligação ao servidor.'
    return erro.response.data?.mensagem || padrao
  }
  return padrao
}

export default api
