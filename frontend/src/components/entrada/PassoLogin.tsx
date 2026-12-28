import { useState, type RefObject } from 'react'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { t } from '@/lib/idioma'

interface PassoLoginProps {
  aberta: boolean
  email: string
  senha: string
  erro: string
  ocupado: boolean
  aPedir: boolean
  demo: { email: string; senha: string } | null
  campoEmail: RefObject<HTMLInputElement | null>
  onEmail: (email: string) => void
  onSenha: (senha: string) => void
  onEntrar: (email: string, senha: string) => void
  onPedirCodigo: () => void
}

export default function PassoLogin({ aberta, email, senha, erro, ocupado, aPedir, demo, campoEmail, onEmail, onSenha, onEntrar, onPedirCodigo }: PassoLoginProps) {
  const [ver, setVer] = useState(false)

  return (
    <form className={`parte p-login ${aberta ? 'aberta' : ''}`} inert={!aberta} onSubmit={(e) => { e.preventDefault(); onEntrar(email, senha) }}>
      {erro && <p role="alert" className="mb-3 erro">{erro}</p>}
      <label className="rotulo" htmlFor="email">{t('Email')}</label>
      <div className="caixa"><Mail size={20} aria-hidden /><input ref={campoEmail} id="email" type="email" autoComplete="email" value={email} onChange={(e) => onEmail(e.target.value)} required /></div>
      <label className="rotulo" htmlFor="senha">{t('Senha')}</label>
      <div className="caixa !mb-1">
        <Lock size={20} aria-hidden /><input id="senha" type={ver ? 'text' : 'password'} autoComplete="current-password" value={senha} onChange={(e) => onSenha(e.target.value)} required />
        <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? t('Esconder a senha') : t('Mostrar a senha')} className="p-2 -mr-2">{ver ? <EyeOff size={20} /> : <Eye size={20} />}</button>
      </div>
      <div className="mb-2 text-right"><button type="button" onClick={onPedirCodigo} disabled={aPedir} className="ligacao">{t('Esqueceste a tua palavra-passe?')}</button></div>
      <button type="submit" disabled={ocupado} className="bt cheio">{ocupado ? t('Entrando...') : t('Entrar')}</button>
      {demo && <button type="button" disabled={ocupado} onClick={() => onEntrar(demo.email, demo.senha)} className="bt contorno">{t('Entrar como visitante')}</button>}
      <p className="mt-4 text-sm text-center">{t('Não tens uma conta? Pede ao administrador.')}</p>
    </form>
  )
}
