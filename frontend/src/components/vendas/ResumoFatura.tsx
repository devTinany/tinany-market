import Foto from '@/components/ui/Foto'
import { formatarData, formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { nomeMetodo } from '@/lib/vendas'
import type { DetalheVenda } from '@/types'

// o que foi vendido, pago e devolvido
export default function ResumoFatura({ venda }: { venda: DetalheVenda }) {
  const dados = [
    [t('Data'), formatarData(venda.data_venda)],
    [t('Vendedor'), venda.vendedor ?? '-'],
    [t('Cliente'), venda.cliente ?? t('Sem cliente')],
  ]

  return (
    <>
      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {dados.map(([nome, valor]) => (
          <div key={nome}>
            <dt className="text-xs text-gray-600">{nome}</dt>
            <dd className="text-sm font-semibold text-gray-900 break-words">{valor}</dd>
          </div>
        ))}
      </dl>

      <div>
        <h3 className="mb-2 text-sm font-bold text-gray-900">{t('Produtos')}</h3>
        <ul className="border-b border-gray-300 divide-y divide-gray-300">
          {venda.itens.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm text-gray-900">
              <Foto imagem={item.imagem} tamanho={36} />
              <span className="flex-1 min-w-0 font-medium">{item.produto_nome} ({item.quantidade}x)</span>
              <span className="whitespace-nowrap">{formatarKz(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        {venda.desconto > 0 && <p className="flex justify-between pt-3 text-sm text-gray-700"><span>{t('Desconto')}</span><span>{formatarKz(venda.desconto)}</span></p>}
        <p className="flex justify-between pt-3 font-bold text-gray-900"><span>{t('Total')}</span><span>{formatarKz(venda.total)}</span></p>
        {venda.iva.map((i) => (
          <p key={i.taxa} className="flex justify-between pt-1 text-xs text-gray-600"><span>{t('IVA incluído ({n}%)', { n: i.taxa })}</span><span>{formatarKz(i.iva)}</span></p>
        ))}
      </div>

      {venda.pagamentos.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-bold text-gray-900">{t('Pagamento')}</h3>
          {venda.pagamentos.map((p) => (
            <p key={p.id} className="flex justify-between py-1 text-sm text-gray-700">
              <span>{nomeMetodo(p.metodo)}{Number(p.troco) > 0 && ` (${t('troco {valor}', { valor: formatarKz(p.troco) })})`}</span>
              <span>{formatarKz(p.valor_pago)}</span>
            </p>
          ))}
        </div>
      )}

      {venda.devolucoes?.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-bold text-gray-900">{t('Devolvido pelo cliente')}</h3>
          <ul className="space-y-2 text-sm text-gray-700">
            {venda.devolucoes.map((d) => (
              <li key={d.id}>
                <p className="flex justify-between gap-3"><span>{d.produto_nome} ({d.quantidade}x)</span><span className="whitespace-nowrap">{formatarKz(d.valor)}</span></p>
                <p className="text-xs text-gray-600 break-words">{formatarData(d.criado_em)}, {d.motivo}{!d.voltou_ao_stock && ` (${t('não voltou ao stock')})`}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
