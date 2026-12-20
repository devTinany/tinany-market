'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { Pencil } from 'lucide-react'
import FormCliente from '@/components/clientes/FormCliente'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Modal from '@/components/ui/Modal'
import LigacaoWhatsApp from '@/components/ui/LigacaoWhatsApp'
import Paginacao from '@/components/ui/Paginacao'
import Tabela from '@/components/ui/Tabela'
import Estado from '@/components/vendas/Estado'
import { formatarData, formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { saudacao } from '@/lib/whatsapp'
import { mensagemErro } from '@/services/api'
import { minhasPermissoes } from '@/services/auth'
import { buscarCliente } from '@/services/clientes'
import { listarVendas } from '@/services/vendas'
import type { Cliente, PaginaVendas } from '@/types'

export default function ClientePage() {
  const id = Number(useParams<{ id: string }>().id)
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [compras, setCompras] = useState<PaginaVendas | null>(null)
  const [pagina, setPagina] = useState(1)
  const [podeEditar, setPodeEditar] = useState(false)
  const [editar, setEditar] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    Promise.all([buscarCliente(id), minhasPermissoes()])
      .then(([c, p]) => {
        if (!ativo) return
        setCliente(c)
        setPodeEditar(p.includes('clientes.editar'))
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar o cliente.')))
    return () => { ativo = false }
  }, [id])

  useEffect(() => {
    let ativo = true
    listarVendas({ cliente_id: id, status: '', pesquisa: '', inicio: '', fim: '', pagina })
      .then((d) => ativo && setCompras(d))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as compras.')))
    return () => { ativo = false }
  }, [id, pagina])

  const contactos = cliente && [
    [t('Telefone'), cliente.telefone],
    [t('Email'), cliente.email],
    [t('NIF'), cliente.nif],
    [t('Morada'), cliente.endereco],
  ]
  const numeros = cliente && [
    [t('Compras'), cliente.num_compras],
    [t('Total gasto'), formatarKz(cliente.total_gasto)],
    [t('Pontos'), cliente.pontos],
    [t('Última compra'), cliente.ultima_compra ? formatarData(cliente.ultima_compra) : '-'],
  ]

  return (
    <div className="p-6">
      <CabecalhoPagina titulo={cliente?.nome ?? t('Cliente')} caminho={[t('Clientes'), cliente?.nome ?? t('Ficha')]} voltar="/dashboard/clientes">
        {cliente && (
          <div className="flex flex-wrap gap-3">
            <LigacaoWhatsApp telefone={cliente.telefone} texto={saudacao(cliente.nome)}>{t('WhatsApp')}</LigacaoWhatsApp>
            {podeEditar && <Botao onClick={() => setEditar(true)} className="flex items-center gap-2"><Pencil size={16} /> {t('Editar')}</Botao>}
          </div>
        )}
      </CabecalhoPagina>
      <div className="space-y-6">
        <Alerta>{erro}</Alerta>
        {!cliente && !erro && <Carregando />}
        {numeros && (
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {numeros.map(([nome, valor]) => (
              <Cartao key={nome}>
                <dt className="text-xs text-gray-600">{nome}</dt>
                <dd className="mt-1 text-lg font-bold text-gray-900">{valor}</dd>
              </Cartao>
            ))}
          </dl>
        )}
        {contactos && (
          <div className="grid items-start gap-6 lg:grid-cols-3 [&>*]:min-w-0">
            <Cartao>
              <h2 className="mb-4 font-bold text-gray-900">{t('Dados')}</h2>
              <dl className="space-y-3">
                {contactos.map(([nome, valor]) => (
                  <div key={nome}>
                    <dt className="text-xs text-gray-600">{nome}</dt>
                    <dd className="text-sm font-semibold text-gray-900 break-words">{valor || '-'}</dd>
                  </div>
                ))}
              </dl>
            </Cartao>
            <Cartao className="lg:col-span-2">
              <h2 className="mb-4 font-bold text-gray-900">{t('Histórico de compras')}</h2>
              {!compras && !erro && <Carregando />}
              {compras && (
                <>
                  <Tabela
                    linhas={compras.vendas}
                    chave={(v) => v.id}
                    vazio={t('Ainda não há compras')}
                    colunas={[
                      { titulo: t('Venda'), mostrar: (v) => <Link href={`/dashboard/vendas/faturas?venda=${v.id}`} className="font-semibold hover:underline">{v.numero_venda}</Link> },
                      { titulo: t('Data'), mostrar: (v) => <span className="whitespace-nowrap">{formatarData(v.data_venda)}</span> },
                      { titulo: t('Estado'), mostrar: (v) => <Estado estado={v.status} /> },
                      { titulo: t('Total'), direita: true, mostrar: (v) => <span className="whitespace-nowrap">{formatarKz(v.total)}</span> },
                    ]}
                  />
                  <div className="pt-4"><Paginacao pagina={compras.pagina} total={compras.totalPaginas} onMudar={setPagina} /></div>
                </>
              )}
            </Cartao>
          </div>
        )}
      </div>

      <Modal aberto={editar} titulo={t('Editar cliente')} onFechar={() => setEditar(false)}>
        <FormCliente cliente={cliente} onGuardado={(novo) => { setCliente(novo); setEditar(false) }} />
      </Modal>
    </div>
  )
}
