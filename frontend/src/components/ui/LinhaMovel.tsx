import type { ReactNode } from 'react'
import Link from 'next/link'

export interface DadosLinha {
  figura?: ReactNode
  titulo: ReactNode
  nota?: ReactNode
  extra?: ReactNode
  valor?: ReactNode
  porBaixo?: ReactNode
  href?: string
  onClick?: () => void
}

export function Figura({ children }: { children: ReactNode }) {
  return <span className="flex items-center justify-center font-bold text-gray-600 rounded-[10px] w-[42px] h-[42px] shrink-0 bg-cizento">{children}</span>
}

// uma linha das listas no telemovel
export default function LinhaMovel({ figura, titulo, nota, extra, valor, porBaixo, href, onClick }: DadosLinha) {
  const dentro = (
    <>
      {figura}
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-gray-900 break-words">{titulo}</span>
        {nota && <span className="block text-[13px] text-gray-600 break-words">{nota}</span>}
        {extra && <span className="block mt-1 text-[13px] text-gray-600">{extra}</span>}
      </span>
      {(valor !== undefined || porBaixo) && (
        <span className="text-right shrink-0">
          {valor !== undefined && <span className="block font-semibold text-gray-900 whitespace-nowrap">{valor}</span>}
          {porBaixo && <span className="block text-[13px] text-gray-600">{porBaixo}</span>}
        </span>
      )}
    </>
  )
  const classe = 'flex items-center w-full gap-3 py-3 text-left min-h-[62px] text-[15px]'
  if (href) return <Link href={href} className={`${classe} active:opacity-60`}>{dentro}</Link>
  if (onClick) return <button type="button" onClick={onClick} className={`${classe} active:opacity-60`}>{dentro}</button>
  return <div className={classe}>{dentro}</div>
}
