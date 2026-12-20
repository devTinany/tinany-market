'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Etiqueta from '@/components/ui/Etiqueta'
import Foto from '@/components/ui/Foto'
import LigacaoWhatsApp from '@/components/ui/LigacaoWhatsApp'
import Modal from '@/components/ui/Modal'
import { avisoEncomenda, estadosEncomenda } from '@/lib/encomendas'
import { formatarData, formatarKz } from '@/lib/formatos'
import { t, traduzirServidor } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { buscarEncomenda, entregarEncomenda, mudarEstado } from '@/services/encomendas'
import type { DetalheEncomenda as Detalhe } from '@/types'

interface DetalheEncomendaProps {
  id: number
  podeGerir: boolean
  onMudou: () => void
}

export default function DetalheEncomenda({ id, podeGerir, onMudou }: DetalheEncomendaProps) {
  const router = useRouter()
  const [encomenda, setEncomenda] = useState<Detalhe | null>(null)
  const [versao, setVersao] = useState(0)
  const [cancelar, setCancelar] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    let ativo = true
    buscarEncomenda(id)
      .then((e) => ativo && setEncomenda(e))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar a encomenda.')))
    return () => { ativo = false }
  }, [id, versao])

  async function executar(acao: () => Promise<void>) {
    setErro('')
    setOcupado(true)
    try {
      await acao()
      setCancelar(false)
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível atualizar a encomenda.'))
    } finally {
      setOcupado(false)
      setVersao((v) => v + 1)
      onMudou()
    }
  }

  // a entrega cria a venda, falta so cobrar
  const entregar = () => executar(async () => {
    router.push(`/dashboard/vendas/faturas?venda=${await entregarEncomenda(id)}`)
  })

  if (!encomenda) return erro ? <Alerta>{erro}</Alerta> : <Carregando />

  const { estado } = encomenda
  const aberta = estado !== 'entregue' && estado !== 'cancelada'
  const dados = [
    [t('Cliente'), encomenda.cliente_nome],
    [t('Telefone'), encomenda.cliente_telefone || '-'],
    [t('Entrega prevista'), encomenda.data_previsao ? formatarData(encomenda.data_previsao) : '-'],
    [t('Registada por'), encomenda.usuario_nome ?? '-'],
  ]

  return (
    <Cartao className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold text-gray-900 break-all">{encomenda.numero_encomenda}</h2>
        <Etiqueta {...estadosEncomenda[estado]} />
      </div>

      <dl className="grid grid-cols-2 gap-4">
        {dados.map(([nome, valor]) => (
          <div key={nome}>
            <dt className="text-xs text-gray-600">{nome}</dt>
            <dd className="text-sm font-semibold text-gray-900 break-words">{valor}</dd>
          </div>
        ))}
      </dl>
      {encomenda.observacoes && <p className="text-sm text-gray-800 break-words">{encomenda.observacoes}</p>}

      <div>
        <ul className="border-b border-gray-300 divide-y divide-gray-300">
          {encomenda.itens.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm text-gray-900">
              <Foto imagem={item.imagem} tamanho={36} />
              <span className="flex-1 min-w-0 font-medium">{item.produto_nome} ({item.quantidade}x)</span>
              <span className="whitespace-nowrap">{formatarKz(item.subtotal)}</span>
            </li>
          ))}
        </ul>
        {encomenda.desconto > 0 && <p className="flex justify-between pt-3 text-sm text-gray-700"><span>{t('Desconto')}</span><span>{formatarKz(encomenda.desconto)}</span></p>}
        <p className="flex justify-between pt-3 font-bold text-gray-900"><span>{t('Total')}</span><span>{formatarKz(encomenda.total)}</span></p>
      </div>

      {!cancelar && <Alerta>{erro}</Alerta>}
      <div className="space-y-3">
        {podeGerir && estado === 'pendente' && <Botao onClick={() => executar(() => mudarEstado(id, 'em_preparacao'))} disabled={ocupado} className="w-full">{t('Começar a preparar')}</Botao>}
        {podeGerir && estado === 'em_preparacao' && <Botao onClick={() => executar(() => mudarEstado(id, 'pronta'))} disabled={ocupado} className="w-full">{t('Marcar como pronta')}</Botao>}
        {podeGerir && estado === 'pronta' && <Botao onClick={entregar} disabled={ocupado} className="w-full">{t('Entregar e cobrar')}</Botao>}
        {encomenda.venda_id && <Link href={`/dashboard/vendas/faturas?venda=${encomenda.venda_id}`} className="block px-5 py-3 text-sm font-semibold text-center text-gray-900 bg-white rounded-lg hover:bg-gray-100">{t('Ver venda {numero}', { numero: encomenda.numero_venda ?? '' })}</Link>}
        <LigacaoWhatsApp telefone={encomenda.cliente_telefone} texto={avisoEncomenda(encomenda.cliente_nome, encomenda.numero_encomenda, estado)} className="w-full">{t('Avisar no WhatsApp')}</LigacaoWhatsApp>
        {podeGerir && aberta && <button type="button" onClick={() => { setErro(''); setCancelar(true) }} className="w-full px-5 py-3 text-sm font-semibold text-red-600 bg-white rounded-lg hover:bg-red-50">{t('Cancelar encomenda')}</button>}
      </div>

      <div>
        <h3 className="mb-2 text-sm font-bold text-gray-900">{t('Histórico')}</h3>
        <ul className="space-y-2">
          {encomenda.historico.map((h) => (
            <li key={h.id} className="text-sm text-gray-800 break-words">
              <strong>{t(estadosEncomenda[h.estado_novo]?.texto ?? h.estado_novo)}</strong>, {formatarData(h.criado_em)}{h.usuario_nome && ` ${t('por {nome}', { nome: h.usuario_nome })}`}
              {h.observacoes && <span className="block text-xs text-gray-600">{traduzirServidor(h.observacoes) ?? h.observacoes}</span>}
            </li>
          ))}
        </ul>
      </div>

      <Modal aberto={cancelar} titulo={t('Cancelar encomenda')} onFechar={() => { setCancelar(false); setErro('') }}>
        <form onSubmit={(e) => { e.preventDefault(); executar(() => mudarEstado(id, 'cancelada', motivo)) }} className="space-y-4">
          <p className="text-sm text-gray-700">{t('Uma encomenda cancelada não pode ser recuperada.')}</p>
          <Campo rotulo={t('Motivo')} value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={255} required />
          <Alerta>{erro}</Alerta>
          <Botao type="submit" variante="perigo" disabled={ocupado} className="w-full">{t('Cancelar encomenda')}</Botao>
        </form>
      </Modal>
    </Cartao>
  )
}
