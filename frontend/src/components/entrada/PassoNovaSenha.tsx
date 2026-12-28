import { Lock } from 'lucide-react'
import { t } from '@/lib/idioma'

interface PassoNovaSenhaProps {
  aberta: boolean
  senha: string
  repetir: string
  erro: string
  ocupado: boolean
  onSenha: (senha: string) => void
  onRepetir: (senha: string) => void
  onGuardar: () => void
  onVoltar: () => void
}

export default function PassoNovaSenha({ aberta, senha, repetir, erro, ocupado, onSenha, onRepetir, onGuardar, onVoltar }: PassoNovaSenhaProps) {
  return (
    <form className={`parte p-nova ${aberta ? 'aberta' : ''}`} inert={!aberta} onSubmit={(e) => { e.preventDefault(); onGuardar() }}>
      <h1 className="text-center">{t('Nova Senha')}</h1>
      <p className="mb-5 text-center">{t('Escolhe uma senha com pelo menos 8 caracteres')}</p>
      {aberta && erro && <p role="alert" className="mb-3 text-center erro">{erro}</p>}
      <label className="rotulo" htmlFor="nova">{t('Senha nova')}</label>
      <div className="caixa"><Lock size={20} aria-hidden /><input id="nova" type="password" autoComplete="new-password" minLength={8} maxLength={72} value={aberta ? senha : ''} onChange={(e) => onSenha(e.target.value)} required /></div>
      <label className="rotulo" htmlFor="repetir">{t('Repetir a senha')}</label>
      <div className="caixa"><Lock size={20} aria-hidden /><input id="repetir" type="password" autoComplete="new-password" value={repetir} onChange={(e) => onRepetir(e.target.value)} required /></div>
      <button type="submit" disabled={ocupado} className="bt cheio">{ocupado ? t('A guardar...') : t('Guardar e entrar')}</button>
      <button type="button" onClick={onVoltar} className="block mx-auto mt-3 ligacao">{t('Voltar ao login')}</button>
    </form>
  )
}
