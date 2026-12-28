import type { RefObject } from 'react'
import type { Fase, Recuperacao } from '@/lib/entradaMovel'
import { t } from '@/lib/idioma'

interface PassoCodigoProps {
  aberta: boolean
  falhou: boolean
  fase: Fase
  email: string
  codigo: string
  erro: string
  recuperacao: Recuperacao
  campoCodigo: RefObject<HTMLInputElement | null>
  onCodigo: (texto: string) => void
  onPedirCodigo: () => void
  onVoltar: () => void
}

// serve para o codigo do email e para a animacao de quem esta a entrar
export default function PassoCodigo({ aberta, falhou, fase, email, codigo, erro, recuperacao, campoCodigo, onCodigo, onPedirCodigo, onVoltar }: PassoCodigoProps) {
  return (
    <div className={`parte p-codigo ${aberta ? 'aberta' : ''}`} inert={!aberta}>
      <h1>{fase === 'entrar' ? t('A verificar os dados') : fase === 'verificar' ? t('A verificar o código') : falhou ? t('Tenta outra vez') : t('Vê o teu email')}</h1>
      {/* o servidor nao diz se a conta existe */}
      {falhou
        ? <p role="alert" className="erro">{fase === 'negado' ? erro : recuperacao.erro}</p>
        : fase === 'entrar' ? <p>{t('Só um momento...')}</p> : <p className="break-words">{t('Se houver uma conta com este email, o código já vai a caminho:')} <strong>{email}</strong></p>}
      <div className="casas">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <div key={n} className={`casa ${n === codigo.length ? 'vez' : ''}`} style={{ '--n': n } as React.CSSProperties}>{codigo[n] && <span>{codigo[n]}</span>}</div>
        ))}
        <input ref={campoCodigo} value={codigo} onChange={(e) => onCodigo(e.target.value)} readOnly={fase !== 'codigo'} inputMode="numeric" autoComplete="one-time-code" aria-label={t('Código de 6 números')} />
      </div>
      {fase === 'codigo' && (
        <>
          {recuperacao.erro && <p role="alert" className="erro">{recuperacao.erro}</p>}
          <button type="button" onClick={onPedirCodigo} disabled={recuperacao.faltam > 0 || recuperacao.ocupado} className="ligacao">
            {recuperacao.faltam > 0 ? t('Pedir outro código em {n}s', { n: recuperacao.faltam }) : t('Pedir outro código')}
          </button>
          <br />
          <button type="button" onClick={onVoltar} className="ligacao">{t('Voltar ao login')}</button>
        </>
      )}
    </div>
  )
}
