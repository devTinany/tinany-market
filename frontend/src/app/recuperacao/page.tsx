'use client'

import { useState } from 'react'
import { Aviso, CaixaEntrada, classeBotao, classeCampo } from '@/components/layout/CaixaEntrada'
import { t } from '@/lib/idioma'
import { useRecuperacao } from '@/lib/recuperacao'

const textos = {
  email: ['Recuperar Senha', 'Insere o teu email para receberes um código de recuperação'],
  codigo: ['Vê o teu email', 'Se houver uma conta com este email, vais receber um código de 6 números'],
  nova: ['Nova Senha', 'Escolhe uma senha com pelo menos 8 caracteres'],
  pronto: ['Nova Senha', ''],
}

export default function RecuperarSenhaPage() {
  const [passo, setPasso] = useState<keyof typeof textos>('email')
  const [email, setEmail] = useState('')
  const [codigo, setCodigo] = useState('')
  const [senha, setSenha] = useState('')
  const [repetir, setRepetir] = useState('')
  const { erro, ocupado, faltam, pedir, confirmar, guardar } = useRecuperacao()

  const enviar = (acao: () => Promise<boolean>, seguinte: typeof passo) => async (e: React.FormEvent) => {
    e.preventDefault()
    if (await acao()) setPasso(seguinte)
  }

  return (
    <CaixaEntrada titulo={t(textos[passo][0])} texto={textos[passo][1] && t(textos[passo][1])}>
      <Aviso>{erro}</Aviso>
      {passo === 'email' && (
        <form onSubmit={enviar(() => pedir(email), 'codigo')} className="flex flex-col gap-3">
          <input type="email" aria-label={t('Email')} placeholder={t('Email')} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={classeCampo} />
          <button type="submit" disabled={ocupado} className={classeBotao}>{ocupado ? t('A enviar...') : t('Enviar código')}</button>
        </form>
      )}
      {passo === 'codigo' && (
        <form onSubmit={enviar(() => confirmar(email, codigo), 'nova')} className="flex flex-col gap-3">
          <input aria-label={t('Código de 6 números')} placeholder={t('Código de 6 números')} inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} autoFocus value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} required className={`${classeCampo} text-center tracking-[.4em] placeholder:tracking-normal`} />
          <button type="submit" disabled={ocupado} className={classeBotao}>{ocupado ? t('A verificar...') : t('Continuar')}</button>
          <button type="button" disabled={ocupado || faltam > 0} onClick={() => pedir(email)} className="text-sm text-gray-700 enabled:underline">{faltam > 0 ? t('Pedir outro código em {n}s', { n: faltam }) : t('Pedir outro código')}</button>
        </form>
      )}
      {passo === 'nova' && (
        <form onSubmit={enviar(() => guardar(senha, repetir), 'pronto')} className="flex flex-col gap-3">
          <input type="password" aria-label={t('Senha nova')} placeholder={t('Senha nova')} autoComplete="new-password" minLength={8} maxLength={72} value={senha} onChange={(e) => setSenha(e.target.value)} required className={classeCampo} />
          <input type="password" aria-label={t('Repetir a senha')} placeholder={t('Repetir a senha')} autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} required className={classeCampo} />
          <button type="submit" disabled={ocupado} className={classeBotao}>{ocupado ? t('A guardar...') : t('Guardar senha')}</button>
        </form>
      )}
      {passo === 'pronto' && <Aviso bom>{t('Senha alterada. Já podes entrar com a nova.')}</Aviso>}
    </CaixaEntrada>
  )
}
