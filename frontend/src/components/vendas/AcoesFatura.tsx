import { Download, Printer } from 'lucide-react'
import Botao from '@/components/ui/Botao'
import { useVendas } from '@/context/vendas'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import type { DetalheVenda } from '@/types'

interface AcoesFaturaProps {
  venda: DetalheVenda
  onAbrir: (janela: 'cobrar' | 'devolver' | 'cancelar') => void
  onImprimir: () => void
  onDescarregar: () => void
}

export default function AcoesFatura({ venda, onAbrir, onImprimir, onDescarregar }: AcoesFaturaProps) {
  const { pode } = useVendas()

  return (
    <div className="space-y-3">
      {venda.status === 'pendente' && pode('vendas.criar') && (
        <Botao onClick={() => onAbrir('cobrar')} className="w-full">{t('Cobrar')} {formatarKz(venda.total)}</Botao>
      )}
      {venda.status === 'paga' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Botao onClick={onImprimir} className="flex items-center justify-center gap-2"><Printer size={16} /> {t('Imprimir recibo')}</Botao>
          <Botao variante="claro" onClick={onDescarregar} className="flex items-center justify-center gap-2"><Download size={16} /> {t('Descarregar recibo')}</Botao>
        </div>
      )}
      {venda.status === 'paga' && pode('vendas.cancelar') && (venda.itens.length > 1 || venda.itens[0]?.quantidade > 1) && (
        <Botao variante="claro" onClick={() => onAbrir('devolver')} className="w-full">{t('Devolver produtos')}</Botao>
      )}
      {venda.status !== 'cancelada' && pode('vendas.cancelar') && (
        <button type="button" onClick={() => onAbrir('cancelar')} className="w-full px-5 py-3 text-sm font-semibold text-red-600 bg-white rounded-lg hover:bg-red-50">{t('Cancelar venda')}</button>
      )}
    </div>
  )
}
