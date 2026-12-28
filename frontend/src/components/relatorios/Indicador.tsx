import { TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react'
import Cartao from '@/components/ui/Cartao'

interface IndicadorProps {
  titulo: string
  valor: string | number
  nota?: string
  icone?: LucideIcon
  // null quando nao ha nada com que comparar
  variacao?: number | null
  comparacao?: string
  className?: string
}

export default function Indicador({ titulo, valor, nota, icone: Icone, variacao, comparacao, className = '' }: IndicadorProps) {
  const comVariacao = variacao !== null && variacao !== undefined
  const sobe = comVariacao && variacao >= 0
  const rodape = nota || (comVariacao ? comparacao : '')

  return (
    <Cartao className={`max-md:flex max-md:flex-col ${className}`}>
      {Icone && (
        <div className="flex items-center justify-between gap-2 mb-3 max-md:order-3 max-md:mt-1 max-md:mb-0">
          <span className="flex items-center justify-center w-10 h-10 rounded-lg max-md:hidden bg-white/70 text-verde"><Icone size={20} /></span>
          {comVariacao && (
            <span className={`flex items-center gap-1 text-xs max-md:text-[13px] font-semibold ${sobe ? 'text-green-800' : 'text-red-700'}`}>
              {sobe ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {sobe && '+'}{variacao.toLocaleString('pt-PT')}%
            </span>
          )}
        </div>
      )}
      <p className="text-xl max-md:order-2 max-md:text-[1.0625rem] font-bold text-gray-900 break-words">{valor}</p>
      <p className="text-sm text-gray-700 max-md:order-1 max-md:text-[13px]">{titulo}</p>
      {rodape && <p className={`mt-1 text-xs text-gray-600 max-md:order-4 ${nota ? '' : 'max-md:hidden'}`}>{rodape}</p>}
    </Cartao>
  )
}
