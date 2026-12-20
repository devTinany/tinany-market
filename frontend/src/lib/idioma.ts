import { mensagens } from './mensagens'
import { lerPreferencias } from './sessao'
import { textos } from './textos'
import type { Idioma } from '@/types'

export const idiomas: Record<Idioma, string> = { pt: 'Português', en: 'English', fr: 'Français' }
const coluna = { en: 0, fr: 1 } as const

// sem sessao fica o ultimo idioma usado neste dispositivo
export function idiomaAtual(): Idioma {
  if (typeof window === 'undefined') return 'pt'
  if (localStorage.getItem('usuario')) return lerPreferencias().idioma
  const ultimo = localStorage.getItem('idioma') ?? ''
  return Object.hasOwn(idiomas, ultimo) ? (ultimo as Idioma) : 'pt'
}

type Valores = Record<string, string | number>

const preencher = (texto: string, valores: Valores) => texto.replace(/\{(\w+)\}/g, (tudo, nome) => String(valores[nome] ?? tudo))

// o texto em portugues e a propria chave
export function t(texto: string, valores?: Valores) {
  const idioma = idiomaAtual()
  const traduzido = idioma === 'pt' || !Object.hasOwn(textos, texto) ? texto : textos[texto][coluna[idioma]]
  return valores ? preencher(traduzido, valores) : traduzido
}

export const contar = (n: number, um: string, varios: string) => t(n === 1 ? um : varios, { n })

// "Jan 2026" ou "Seg", nos graficos
export const traduzirRotulo = (rotulo: string) => rotulo.replace(/^\p{L}+/u, (nome) => t(nome))

// mensagens com nomes ou numeros la dentro
const modelos = Object.keys(mensagens).filter((m) => m.includes('{')).map((modelo) => {
  const regra = modelo.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, (_, nome) => `(?<${nome}>${nome === 'numero' ? '\\S*\\d' : '.+'})`)
  return { modelo, regra: new RegExp(`^${regra}$`) }
})

// null quando nao ha traducao
export function traduzirServidor(texto: string | null | undefined) {
  if (!texto) return null
  const idioma = idiomaAtual()
  if (idioma === 'pt') return texto
  if (Object.hasOwn(mensagens, texto)) return mensagens[texto][coluna[idioma]]
  for (const { modelo, regra } of modelos) {
    const valores = regra.exec(texto)?.groups
    if (valores) return preencher(mensagens[modelo][coluna[idioma]], valores)
  }
  return null
}
