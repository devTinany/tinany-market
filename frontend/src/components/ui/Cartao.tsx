import type { ReactNode } from 'react'

interface CartaoProps {
  children: ReactNode
  selecionado?: boolean
  onClick?: () => void
  className?: string
}

export default function Cartao({ children, selecionado = false, onClick, className = '' }: CartaoProps) {
  const estilo = `rounded-2xl p-5 ${selecionado ? 'bg-dour' : 'bg-cizento'} ${className}`

  if (!onClick) return <div className={estilo}>{children}</div>
  return (
    <button type="button" onClick={onClick} aria-pressed={selecionado} className={`${estilo} text-left transition-colors ${selecionado ? '' : 'hover:bg-[#cbd4ce]'}`}>
      {children}
    </button>
  )
}
