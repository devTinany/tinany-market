import { formatarDia, formatarHora } from './formatos'
import { t } from './idioma'

const cores = ['#8a6820', '#2f6f69', '#a04a36', '#46658c', '#74507f', '#55702f']

// a mesma pessoa ou equipa fica sempre com a mesma cor
export const corDe = (id: number) => cores[id % cores.length]

export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/)
  return ((partes[0]?.[0] ?? '') + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase()
}

export const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0]

export function nomeDia(data: string) {
  const ontem = new Date()
  ontem.setDate(ontem.getDate() - 1)
  const dia = new Date(data).toDateString()
  if (dia === new Date().toDateString()) return t('Hoje')
  return dia === ontem.toDateString() ? t('Ontem') : formatarDia(data)
}

// na lista: agora, 12 min, 09:40, Ontem, 03/12/2026
export function haQuanto(data: string) {
  const minutos = Math.floor((Date.now() - new Date(data).getTime()) / 60000)
  if (minutos < 1) return t('agora')
  if (minutos < 60) return `${minutos} min`
  const dia = nomeDia(data)
  return dia === t('Hoje') ? formatarHora(data) : dia
}

export const resumoMensagem = (m: { texto: string; anexo_nome: string | null }) => m.texto || m.anexo_nome || t('Ficheiro')
