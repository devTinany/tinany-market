import { useSyncExternalStore } from 'react'

// se o servidor responde ou nao; quem avisa e o services/api, a cada pedido
let ligada = true
let aVer = false
let espera: ReturnType<typeof setTimeout> | undefined
const ouvintes = new Set<() => void>()
const base = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/$/, '')

export const temRede = () => ligada

export function ouvirRede(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  return () => { ouvintes.delete(ouvinte) }
}

export const useRede = () => useSyncExternalStore(ouvirRede, temRede, () => true)

export function marcarRede(valor: boolean) {
  if (ligada === valor) return
  ligada = valor
  clearTimeout(espera)
  if (!valor) espera = setTimeout(verificarRede, 3000)
  ouvintes.forEach((ouvinte) => ouvinte())
}

// qualquer resposta serve, mesmo um erro: quer dizer que chegou la
export async function verificarRede() {
  if (aVer) return
  aVer = true
  try {
    await fetch(`${base}/loja`, { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(20000) })
    marcarRede(true)
  } catch {
    marcarRede(false)
    clearTimeout(espera)
    espera = setTimeout(verificarRede, 5000)
  } finally {
    aVer = false
  }
}

// erro que ja vem com a mensagem certa para mostrar
export class ErroLocal extends Error {}

// pede ao servidor; se nao houver internet usa o que esta guardado no aparelho
export async function ouLocal<T>(pedir: () => Promise<T>, local: () => T) {
  if (ligada) {
    try {
      return await pedir()
    } catch (erro) {
      if (ligada) throw erro
    }
  }
  return local()
}
