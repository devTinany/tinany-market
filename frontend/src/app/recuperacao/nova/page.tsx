'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Aviso, CaixaEntrada, classeBotao, classeCampo } from '@/components/layout/CaixaEntrada'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { escolherNovaSenha } from '@/services/auth'

function NovaSenha() {
  const codigo = useSearchParams().get('codigo') ?? ''
  const [senha, setSenha] = useState('')
  const [repetir, setRepetir] = useState('')
  const [pronto, setPronto] = useState(false)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (senha !== repetir) return setErro(t('As senhas não são iguais.'))
    setErro('')
    setOcupado(true)
    try {
      await escolherNovaSenha(codigo, senha)
      setPronto(true)
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível mudar a senha.'))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <CaixaEntrada titulo={t('Nova Senha')} texto={t('Escolhe uma senha com pelo menos 8 caracteres')}>
      <Aviso>{erro}</Aviso>
      {pronto ? <Aviso bom>{t('Senha alterada. Já podes entrar com a nova.')}</Aviso> : (
        <form onSubmit={guardar} className="flex flex-col gap-3">
          <input type="password" aria-label={t('Senha nova')} placeholder={t('Senha nova')} autoComplete="new-password" minLength={8} maxLength={72} value={senha} onChange={(e) => setSenha(e.target.value)} required className={classeCampo} />
          <input type="password" aria-label={t('Repetir a senha')} placeholder={t('Repetir a senha')} autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} required className={classeCampo} />
          <button type="submit" disabled={ocupado} className={classeBotao}>{ocupado ? t('A guardar...') : t('Guardar senha')}</button>
        </form>
      )}
    </CaixaEntrada>
  )
}

export default function NovaSenhaPage() {
  return <Suspense><NovaSenha /></Suspense>
}
