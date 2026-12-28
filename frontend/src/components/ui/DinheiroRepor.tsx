import { Wallet } from 'lucide-react'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'

// quanto custa comprar o que a previsao sugere, so no telemovel
export default function DinheiroRepor({ dias, valor }: { dias: number; valor: number }) {
  if (valor <= 0) return null
  return (
    <div className="flex items-center gap-3 p-3.5 rounded-[14px] bg-dour/15 md:hidden">
      <span className="flex items-center justify-center w-[42px] h-[42px] rounded-xl shrink-0 bg-dour text-[#1a1a1a]"><Wallet size={20} aria-hidden /></span>
      <span>
        <span className="block text-[13px] text-dourado">{t('Dinheiro para repor ({n} dias)', { n: dias })}</span>
        <span className="block text-xl font-bold text-gray-900">{formatarKz(valor)}</span>
      </span>
    </div>
  )
}
