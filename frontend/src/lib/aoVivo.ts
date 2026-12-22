import { useEffect, useRef, useSyncExternalStore } from 'react'
import api from '@/services/api'

// avisos do servidor quando algo muda; uma so ligacao para a pagina toda
// usa fetch em vez de EventSource para o token ir no cabecalho e nao no endereco
export type TipoAviso = 'vendas' | 'stock' | 'caixa' | 'clientes' | 'tudo'

const ouvintes = new Set<(tipo: TipoAviso) => void>()
const avisarEstado = new Set<() => void>()
let ligado = false
let controlo: AbortController | null = null
let tentativas = 0
let espera: ReturnType<typeof setTimeout> | undefined

function mudarEstado(valor: boolean) {
  if (ligado === valor) return
  ligado = valor
  avisarEstado.forEach((f) => f())
}

function lerBloco(bloco: string) {
  const evento = /^event: (.+)$/m.exec(bloco)?.[1]
  if (evento === 'ligado') {
    tentativas = 0
    mudarEstado(true)
  }
  if (evento === 'mudanca') {
    try {
      const { tipo } = JSON.parse(/^data: (.+)$/m.exec(bloco)?.[1] ?? '{}') as { tipo: TipoAviso }
      ouvintes.forEach((f) => f(tipo))
    } catch {
      // aviso estragado, ignora
    }
  }
}

async function ligar() {
  const token = localStorage.getItem('token')
  if (!token || controlo || ouvintes.size === 0) return
  const meu = new AbortController()
  controlo = meu
  try {
    const res = await fetch(`${(api.defaults.baseURL ?? '').replace(/\/$/, '')}/eventos`, { headers: { Authorization: `Bearer ${token}` }, signal: meu.signal })
    if (!res.ok || !res.body) throw new Error(String(res.status))
    const leitor = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let resto = ''
    for (;;) {
      const { value, done } = await leitor.read()
      if (done) break
      const blocos = (resto + value).split('\n\n')
      resto = blocos.pop() ?? ''
      blocos.forEach(lerBloco)
    }
  } catch {
    // caiu ou foi recusada: volta a tentar mais abaixo
  } finally {
    mudarEstado(false)
    if (controlo === meu) controlo = null
    // espera cada vez mais entre tentativas, ate 30 segundos
    if (!meu.signal.aborted && ouvintes.size > 0) {
      tentativas++
      espera = setTimeout(ligar, Math.min(30_000, 1000 * 2 ** Math.min(tentativas, 5)))
    }
  }
}

function desligar() {
  clearTimeout(espera)
  controlo?.abort()
  controlo = null
  mudarEstado(false)
}

function ouvir(fn: (tipo: TipoAviso) => void) {
  ouvintes.add(fn)
  if (ouvintes.size === 1) ligar()
  return () => {
    ouvintes.delete(fn)
    if (ouvintes.size === 0) desligar()
  }
}

// chama "fn" quando chega um aviso de um destes tipos; varios avisos seguidos contam como um
// com "ativo" a false nao liga (por exemplo, antes de entrar)
export function useAoVivo(tipos: TipoAviso[], fn: () => void, ativo = true, ms = 800) {
  const atual = useRef(fn)
  useEffect(() => { atual.current = fn })
  const chave = tipos.join(',')

  useEffect(() => {
    if (!ativo) return
    const quero = new Set([...chave.split(','), 'tudo'])
    let pausa: ReturnType<typeof setTimeout> | undefined
    const parar = ouvir((tipo) => {
      if (!quero.has(tipo)) return
      clearTimeout(pausa)
      pausa = setTimeout(() => atual.current(), ms)
    })
    return () => {
      clearTimeout(pausa)
      parar()
    }
  }, [chave, ativo, ms])
}

export function useLigadoAoVivo() {
  return useSyncExternalStore(
    (f) => { avisarEstado.add(f); return () => { avisarEstado.delete(f) } },
    () => ligado,
    () => false,
  )
}
