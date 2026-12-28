import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { Search } from 'lucide-react'

interface CampoProps extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string
  erro?: string
  extra?: ReactNode
  // nas pesquisas o telemovel so mostra a lupa, a nao ser que o nome faca falta
  comNome?: boolean
}

export default function Campo({ rotulo, erro, extra, comNome = false, id, className = '', ...props }: CampoProps) {
  const idGerado = useId()
  const idCampo = id || idGerado
  const pesquisa = props.type === 'search'

  return (
    <div>
      <label htmlFor={idCampo} className={`block text-xs font-medium text-gray-600 mb-1 ${pesquisa && !comNome ? 'max-md:sr-only' : ''}`}>{rotulo}</label>
      <div className="relative">
        <input
          id={idCampo}
          aria-invalid={Boolean(erro)}
          className={`campo w-full ${pesquisa ? 'max-md:pl-11' : ''} px-4 py-2.5 bg-cizento border rounded-lg text-sm focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour ${erro ? 'border-red-500' : 'border-transparent'} ${className}`}
          {...props}
        />
        {pesquisa && <Search size={18} aria-hidden className="absolute text-gray-600 -translate-y-1/2 pointer-events-none left-3.5 top-1/2 md:hidden" />}
        {extra && <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">{extra}</div>}
      </div>
      {erro && <p className="text-xs text-red-600 mt-1">{erro}</p>}
    </div>
  )
}
