import api from './api'
import type { EstadoCopias } from '@/types'

export async function verCopias() {
  const { data } = await api.get<EstadoCopias>('/copias')
  return data
}

export async function fazerCopia() {
  const { data } = await api.post<EstadoCopias>('/copias')
  return data
}

export async function descarregarCopia(nome: string) {
  const { data } = await api.get<Blob>(`/copias/${nome}`, { responseType: 'blob' })
  const url = URL.createObjectURL(data)
  const ligacao = document.createElement('a')
  ligacao.href = url
  ligacao.download = nome
  ligacao.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
