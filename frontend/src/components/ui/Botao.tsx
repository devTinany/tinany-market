import type { ButtonHTMLAttributes } from 'react'

const estilos = {
  principal: 'bg-dour hover:bg-[#9a7420] text-white',
  secundario: 'bg-cizento hover:bg-cizento-escuro text-gray-900',
  claro: 'bg-white max-md:bg-cizento hover:bg-gray-100 text-gray-900',
  perigo: 'bg-red-600 hover:bg-red-700 text-white',
}

interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: keyof typeof estilos
}

export default function Botao({ variante = 'principal', type = 'button', className = '', ...props }: BotaoProps) {
  return (
    <button
      type={type}
      className={`px-5 py-3 max-md:min-h-12 max-md:text-[15px] max-md:active:scale-[.98] text-sm font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed ${estilos[variante]} ${className}`}
      {...props}
    />
  )
}
