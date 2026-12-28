import { useRef, useState } from 'react'
import { t } from '@/lib/idioma'
import { useRecuperacao } from '@/lib/recuperacao'

export type Fase = 'login' | 'entrar' | 'negado' | 'codigo' | 'verificar' | 'errado' | 'nova' | 'pronto'

const pausa = (ms: number) => new Promise((feito) => setTimeout(feito, ms))

// os passos da entrada no telemovel; onEntrar devolve o erro, ou texto vazio quando entrou
export function useEntradaMovel(onEntrar: (email: string, senha: string) => Promise<string>, onPronto: () => void) {
  const [fase, setFase] = useState<Fase>('login')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [repetir, setRepetir] = useState('')
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [mudou, setMudou] = useState(false)
  const campoEmail = useRef<HTMLInputElement>(null)
  const campoCodigo = useRef<HTMLInputElement>(null)
  const recuperacao = useRecuperacao()

  async function entrar(comEmail: string, comSenha: string) {
    setErro('')
    setCodigo('')
    setOcupado(true)
    setFase('entrar')
    // a roda da pelo menos uma volta, para nao piscar
    const [falhou] = await Promise.all([onEntrar(comEmail, comSenha), pausa(1300)])
    if (falhou) {
      setErro(falhou)
      setFase('negado')
      await pausa(1500)
      setFase('login')
      setOcupado(false)
      return
    }
    setFase('pronto')
    await pausa(1100)
    onPronto()
  }

  async function pedirCodigo() {
    if (!campoEmail.current?.checkValidity()) {
      setErro(t('Escreve o teu email para receberes o código.'))
      campoEmail.current?.focus()
      return
    }
    setErro('')
    if (await recuperacao.pedir(email)) {
      setCodigo('')
      setFase('codigo')
      setTimeout(() => campoCodigo.current?.focus(), 900)
    }
  }

  async function escreverCodigo(texto: string) {
    const novo = texto.replace(/\D/g, '').slice(0, 6)
    setCodigo(novo)
    recuperacao.limparErro()
    if (novo.length < 6) return
    campoCodigo.current?.blur()
    setFase('verificar')
    // a roda da pelo menos uma volta, para nao piscar
    const [certo] = await Promise.all([recuperacao.confirmar(email, novo), pausa(1300)])
    if (certo) {
      setSenha('')
      setRepetir('')
      setFase('nova')
      return
    }
    setFase('errado')
    await pausa(1500)
    setCodigo('')
    setFase('codigo')
    campoCodigo.current?.focus()
  }

  async function guardarSenha() {
    if (!await recuperacao.guardar(senha, repetir)) return
    setMudou(true)
    await entrar(email, senha)
  }

  function voltar() {
    recuperacao.limparErro()
    setErro('')
    setFase('login')
  }

  return {
    fase, email, setEmail, senha, setSenha, repetir, setRepetir, codigo, erro, ocupado, mudou,
    campoEmail, campoCodigo, recuperacao, entrar, pedirCodigo, escreverCodigo, guardarSenha, voltar,
  }
}

export type Recuperacao = ReturnType<typeof useRecuperacao>
