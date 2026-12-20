'use client'

import { useState } from 'react'
import { Aviso, CaixaEntrada, classeBotao, classeCampo } from '@/components/layout/CaixaEntrada'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { pedirRecuperacao } from '@/services/auth'

export default function RecuperarSenhaPage() {
  const [email, setEmail] = useState('')
  const [resposta, setResposta] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    try {
      setResposta(await pedirRecuperacao(email))
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível enviar o pedido.'))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <CaixaEntrada titulo={t('Recuperar Senha')} texto={t('Insere o teu email para receberes um link de recuperação')}>
      <Aviso>{erro}</Aviso>
      {resposta ? <Aviso bom>{resposta}</Aviso> : (
        <form onSubmit={enviar} className="flex flex-col gap-3">
          <input type="email" aria-label={t('Email')} placeholder={t('Email')} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={classeCampo} />
          <button type="submit" disabled={ocupado} className={classeBotao}>{ocupado ? t('A enviar...') : t('Enviar Link de Recuperação')}</button>
        </form>
      )}
    </CaixaEntrada>
  )
}
