import type { ReactNode } from 'react'

interface CartaoProps {
  children: ReactNode
  selecionado?: boolean
  onClick?: () => void
  desativado?: boolean
  className?: string
}

export default function Cartao({ children, selecionado = false, onClick, desativado = false, className = '' }: CartaoProps) {
  const estilo = `caixa-movel entra ${selecionado ? 'escolhida' : ''} rounded-2xl p-5 ${selecionado ? 'bg-dour' : 'bg-cizento'} ${className}`

  if (!onClick) return <div className={estilo}>{children}</div>
  return (
    <button type="button" onClick={onClick} disabled={desativado} aria-pressed={selecionado} className={`${estilo} text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${selecionado ? '' : 'enabled:hover:bg-cizento-escuro'}`}>
      {children}
    </button>
  )
}
