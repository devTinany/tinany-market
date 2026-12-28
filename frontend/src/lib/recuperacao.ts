import { useEffect, useState } from 'react'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { confirmarCodigo, escolherNovaSenha, pedirRecuperacao } from '@/services/auth'

// o servidor so manda um codigo por minuto a cada conta
const ESPERA = 60

// os passos sao iguais no telemovel e no computador, so muda o aspeto
export function useRecuperacao() {
  const [chave, setChave] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [faltam, setFaltam] = useState(0)

  useEffect(() => {
    if (faltam <= 0) return
    const espera = setTimeout(() => setFaltam(faltam - 1), 1000)
    return () => clearTimeout(espera)
  }, [faltam])

  // devolve se correu bem
  async function tentar(pedido: () => Promise<void>, padrao: string) {
    setErro('')
    setOcupado(true)
    try {
      await pedido()
      return true
    } catch (e) {
      setErro(mensagemErro(e, padrao))
      return false
    } finally {
      setOcupado(false)
    }
  }

  return {
    erro,
    ocupado,
    faltam,
    limparErro: () => setErro(''),
    pedir: (email: string) => tentar(async () => {
      await pedirRecuperacao(email)
      setFaltam(ESPERA)
    }, 'Não foi possível enviar o pedido.'),
    confirmar: (email: string, codigo: string) => tentar(async () => setChave(await confirmarCodigo(email, codigo)), 'Não foi possível verificar o código.'),
    async guardar(senha: string, repetir: string) {
      if (senha !== repetir) {
        setErro(t('As senhas não são iguais.'))
        return false
      }
      return tentar(() => escolherNovaSenha(chave, senha), 'Não foi possível mudar a senha.')
    },
  }
}
