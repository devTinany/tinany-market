import { useId, type SelectHTMLAttributes } from 'react'

interface SelecaoProps extends SelectHTMLAttributes<HTMLSelectElement> {
  rotulo: string
  opcoes: { valor: string | number; texto: string }[]
}

export default function Selecao({ rotulo, opcoes, className = '', ...props }: SelecaoProps) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-gray-600 mb-1">{rotulo}</label>
      <select
        id={id}
        className={`campo w-full px-4 py-2.5 bg-cizento border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour ${className}`}
        {...props}
      >
        {opcoes.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
      </select>
    </div>
  )
}
