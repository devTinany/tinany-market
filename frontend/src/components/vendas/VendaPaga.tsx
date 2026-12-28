import { Check, Download, Plus, Printer } from 'lucide-react'
import Link from 'next/link'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'

interface VendaPagaProps {
  numero?: string
  total: string
  troco: number
  erro?: string
  // sem internet ainda nao ha recibo
  onImprimir?: () => void
  onDescarregar?: () => void
  onNova?: () => void
}

// o que se ve no telemovel logo depois de cobrar
export default function VendaPaga({ numero, total, troco, erro, onImprimir, onDescarregar, onNova }: VendaPagaProps) {
  return (
    <div className="space-y-5">
      <div className="text-center text-gray-900" role="status">
        <span className="flex items-center justify-center mx-auto mb-3 text-white rounded-full w-18 h-18 bg-[#1a3c3a]"><Check size={34} strokeWidth={2.5} aria-hidden /></span>
        {numero && <p className="text-sm text-gray-600">{numero}</p>}
        <p className="text-2xl font-bold com-serifa">{formatarKz(total)}</p>
        {troco > 0 && <p className="mt-1">{t('Troco a dar:')} <strong>{formatarKz(troco)}</strong></p>}
      </div>
      <Alerta>{erro}</Alerta>
      {!onImprimir && <p className="text-sm text-center text-gray-700">{t('A venda ficou guardada neste aparelho. O recibo sai quando a internet voltar e a venda for enviada.')}</p>}
      {onImprimir && <div className="grid grid-cols-2 gap-2">
        <Botao variante="secundario" onClick={onImprimir} className="flex items-center justify-center gap-2 !px-2"><Printer size={18} /> {t('Imprimir')}</Botao>
        <Botao variante="secundario" onClick={onDescarregar} className="flex items-center justify-center gap-2 !px-2"><Download size={18} /> {t('Descarregar')}</Botao>
      </div>}
      {onNova
        ? <Botao onClick={onNova} className="flex items-center justify-center w-full gap-2"><Plus size={18} /> {t('Nova venda')}</Botao>
        : <Link href="/dashboard/vendas" className="flex items-center justify-center gap-2 font-semibold text-white rounded-lg min-h-12 bg-dour"><Plus size={18} /> {t('Nova venda')}</Link>}
    </div>
  )
}
