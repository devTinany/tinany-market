import { useState } from 'react'
import { mensagemErro } from '@/services/api'
import { t } from './idioma'

// estado comum dos botoes "Guardar"
export function useGuardar(padrao = t('Não foi possível guardar.')) {
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [guardado, setGuardado] = useState(false)

  async function guardar(acao: () => Promise<void>) {
    setErro('')
    setGuardado(false)
    setOcupado(true)
    try {
      await acao()
      setGuardado(true)
    } catch (e) {
      setErro(mensagemErro(e, padrao))
    } finally {
      setOcupado(false)
    }
  }

  const mudou = () => setGuardado(false)
  return { erro, setErro, ocupado, guardado, mudou, guardar }
}
