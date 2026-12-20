import { useId, type InputHTMLAttributes, type ReactNode } from 'react'

interface CampoProps extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string
  erro?: string
  extra?: ReactNode
}

export default function Campo({ rotulo, erro, extra, id, className = '', ...props }: CampoProps) {
  const idGerado = useId()
  const idCampo = id || idGerado

  return (
    <div>
      <label htmlFor={idCampo} className="block text-xs font-medium text-gray-600 mb-1">{rotulo}</label>
      <div className="relative">
        <input
          id={idCampo}
          aria-invalid={Boolean(erro)}
          className={`w-full px-4 py-2.5 bg-cizento border rounded-lg text-sm focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour ${erro ? 'border-red-500' : 'border-transparent'} ${className}`}
          {...props}
        />
        {extra && <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center">{extra}</div>}
      </div>
      {erro && <p className="text-xs text-red-600 mt-1">{erro}</p>}
    </div>
  )
}
