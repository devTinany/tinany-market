import api from './api'
import type { Loja } from '@/types'

export async function buscarLoja() {
  const { data } = await api.get<Loja>('/loja')
  return data
}

export async function guardarLoja(loja: Loja) {
  const { data } = await api.put<Loja>('/loja', loja)
  return data
}
