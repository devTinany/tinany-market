'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Download, Printer } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Carregando from '@/components/ui/Carregando'
import Foto from '@/components/ui/Foto'
import Modal from '@/components/ui/Modal'
import { useVendas } from '@/context/vendas'
import { formatarData, formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { useTelemovel } from '@/lib/telemovel'
import { nomeMetodo } from '@/lib/vendas'
import { mensagemErro } from '@/services/api'
import { buscarLoja } from '@/services/loja'
import { buscarVenda, cobrarVenda, descarregarRecibo, imprimirRecibo } from '@/services/vendas'
import type { DetalheVenda } from '@/types'
import Estado from './Estado'
import FormCancelar from './FormCancelar'
import FormCobrar from './FormCobrar'
import FormDevolver from './FormDevolver'
import VendaPaga from './VendaPaga'

interface DetalheFaturaProps {
  id: number
  onMudou: () => void
}

export default function DetalheFatura({ id, onMudou }: DetalheFaturaProps) {
  const { pode } = useVendas()
  const telemovel = useTelemovel()
  // no telemovel, quem acaba a venda passa logo a cobranca
  const cobrarLogo = useSearchParams().has('cobrar')
  const [venda, setVenda] = useState<DetalheVenda | null>(null)
  const [versao, setVersao] = useState(0)
  const [erro, setErro] = useState('')
  const [janela, setJanela] = useState<'cobrar' | 'cancelar' | 'devolver' | 'paga' | null>(cobrarLogo ? 'cobrar' : null)
  const [troco, setTroco] = useState<number | null>(null)
  const [devolvido, setDevolvido] = useState<{ valor: number; dinheiro: number } | null>(null)

  useEffect(() => {
    let ativo = true
    buscarVenda(id)
      .then((v) => { if (ativo) { setVenda(v); setErro('') } })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar a venda.')))
    return () => { ativo = false }
  }, [id, versao])

  function atualizar() {
    setJanela(null)
    setVersao((v) => v + 1)
    onMudou()
  }

  async function recibo() {
    if (!venda) return
    try {
      await descarregarRecibo(venda.id, venda.numero_venda)
      setErro('')
    } catch {
      setErro(t('Não foi possível descarregar o recibo.'))
    }
  }

  async function imprimir() {
    try {
      await imprimirRecibo(id)
      setErro('')
    } catch {
      setErro(t('Não foi possível imprimir o recibo. Descarrega-o e imprime a partir do ficheiro.'))
    }
  }

  async function cobrada(valor: number) {
    setTroco(valor)
    atualizar()
    if (telemovel) setJanela('paga')
    const loja = await buscarLoja().catch(() => null)
    if (loja?.imprimir_sozinho) await imprimir()
  }

  if (!venda) return erro ? <Alerta>{erro}</Alerta> : <Carregando />

  const dados = [
    [t('Data'), formatarData(venda.data_venda)],
    [t('Vendedor'), venda.vendedor ?? '-'],
    [t('Cliente'), venda.cliente ?? t('Sem cliente')],
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-gray-900">{venda.numero_venda}</h2>
        <Estado estado={venda.status} />
      </div>

      {troco !== null && venda.status === 'paga' && (
        <p role="status" className="px-4 py-3 text-sm text-green-800 bg-green-100 rounded-lg">
          {t('Pagamento registado.')} {troco > 0 && <>{t('Troco a dar:')} <strong>{formatarKz(troco)}</strong></>}
        </p>
      )}

      {devolvido && (
        <p role="status" className="px-4 py-3 text-sm text-green-800 bg-green-100 rounded-lg">
          {t('Devolução registada. Dá ao cliente:')} <strong>{formatarKz(devolvido.valor)}</strong>
          {devolvido.valor > devolvido.dinheiro && ` (${t('{valor} pelo meio com que pagou', { valor: formatarKz(devolvido.valor - devolvido.dinheiro) })})`}
        </p>
      )}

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

      <Alerta>{erro}</Alerta>
      <div className="space-y-3">
        {venda.status === 'pendente' && pode('vendas.criar') && (
          <Botao onClick={() => setJanela('cobrar')} className="w-full">{t('Cobrar')} {formatarKz(venda.total)}</Botao>
        )}
        {venda.status === 'paga' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Botao onClick={imprimir} className="flex items-center justify-center gap-2"><Printer size={16} /> {t('Imprimir recibo')}</Botao>
            <Botao variante="claro" onClick={recibo} className="flex items-center justify-center gap-2"><Download size={16} /> {t('Descarregar recibo')}</Botao>
          </div>
        )}
        {venda.status === 'paga' && pode('vendas.cancelar') && (venda.itens.length > 1 || venda.itens[0]?.quantidade > 1) && (
          <Botao variante="claro" onClick={() => setJanela('devolver')} className="w-full">{t('Devolver produtos')}</Botao>
        )}
        {venda.status !== 'cancelada' && pode('vendas.cancelar') && (
          <button type="button" onClick={() => setJanela('cancelar')} className="w-full px-5 py-3 text-sm font-semibold text-red-600 bg-white rounded-lg hover:bg-red-50">{t('Cancelar venda')}</button>
        )}
      </div>

      <Modal aberto={janela === 'cobrar' && venda.status === 'pendente'} titulo={t('Cobrar')} onFechar={() => setJanela((j) => (j === 'cobrar' ? null : j))}>
        <FormCobrar total={venda.total} cobrar={(p) => cobrarVenda(venda.id, p)} onCobrada={cobrada} />
      </Modal>
      <Modal aberto={janela === 'paga'} titulo={t('Venda paga')} onFechar={() => setJanela(null)}>
        <VendaPaga numero={venda.numero_venda} total={venda.total} troco={troco ?? 0} erro={erro} onImprimir={imprimir} onDescarregar={recibo} />
      </Modal>
      <Modal aberto={janela === 'devolver'} titulo={t('Devolver produtos')} onFechar={() => setJanela(null)}>
        <FormDevolver venda={venda} onDevolvido={(resultado) => { setDevolvido(resultado); setTroco(null); atualizar() }} />
      </Modal>
      <Modal aberto={janela === 'cancelar'} titulo={t('Cancelar venda')} onFechar={() => setJanela(null)}>
        <FormCancelar venda={venda} onCancelada={atualizar} />
      </Modal>
    </div>
  )
}
