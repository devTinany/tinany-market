import { Pencil, Trash2 } from 'lucide-react'
import Botao from '@/components/ui/Botao'
import Etiqueta from '@/components/ui/Etiqueta'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import type { Produto } from '@/types'

interface FichaProdutoProps {
  produto: Produto
  estado: { texto: string; cor: string }
  podeEditar: boolean
  onStock: () => void
  onEditar: () => void
  onEliminar: () => void
}

// tudo sobre um produto, so no telemovel
export default function FichaProduto({ produto: p, estado, podeEditar, onStock, onEditar, onEliminar }: FichaProdutoProps) {
  const numeros: [string, string, string?][] = [
    [t('Preço'), formatarKz(p.preco)],
    [t('Stock'), String(p.estoque), t('mínimo {n}', { n: p.estoque_minimo })],
  ]
  if (podeEditar && p.preco_custo != null) numeros.push([t('Preço de custo'), formatarKz(p.preco_custo)])
  const dados = [
    [t('Categoria'), p.categoria_nome ?? t('Sem categoria')],
    [t('Fornecedor'), p.fornecedor_nome ?? '-'],
    [t('Código de barras'), p.codigo_barras || '-'],
  ]

  return (
    <div className="space-y-3.5">
      <dl className="grid grid-cols-2 gap-2.5 [&>*:last-child:nth-child(odd)]:col-span-2">
        {numeros.map(([nome, valor, nota]) => (
          <div key={nome} className="caixa-movel">
            <dt className="text-[13px] text-gray-600">{nome}</dt>
            <dd className="text-[1.0625rem] font-bold text-gray-900">{valor}</dd>
            {nota && <dd className="text-xs text-gray-600">{nota}</dd>}
          </div>
        ))}
      </dl>
      <dl className="divide-y caixa-movel !py-0 divide-linha text-[15px]">
        <div className="flex items-center justify-between gap-4 py-3.5"><dt className="text-gray-900">{t('Estado')}</dt><dd><Etiqueta {...estado} /></dd></div>
        {dados.map(([nome, valor]) => (
          <div key={nome} className="flex justify-between gap-4 py-3.5"><dt className="text-gray-900">{nome}</dt><dd className="min-w-0 text-right text-gray-700 break-words">{valor}</dd></div>
        ))}
      </dl>
      <Botao onClick={onStock} className="w-full">{t('Stock')}</Botao>
      {podeEditar && (
        <div className="grid grid-cols-2 gap-2">
          <Botao variante="secundario" onClick={onEditar} className="flex items-center justify-center gap-2"><Pencil size={18} /> {t('Editar')}</Botao>
          <Botao variante="secundario" onClick={onEliminar} className="flex items-center justify-center gap-2 !text-red-700"><Trash2 size={18} /> {t('Eliminar')}</Botao>
        </div>
      )}
    </div>
  )
}
