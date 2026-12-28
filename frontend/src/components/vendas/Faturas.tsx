'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Calendar, Plus, ReceiptText } from 'lucide-react'
import Topo from '@/components/layout/Topo'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Fichas from '@/components/ui/Fichas'
import Filtros from '@/components/ui/Filtros'
import LinhaMovel, { Figura } from '@/components/ui/LinhaMovel'
import Paginacao from '@/components/ui/Paginacao'
import Selecao from '@/components/ui/Selecao'
import { formatarData, formatarKz, formatarRecente } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { estadosVenda } from '@/lib/vendas'
import { mensagemErro } from '@/services/api'
import { listarVendas } from '@/services/vendas'
import type { FiltrosVenda, PaginaVendas } from '@/types'
import DetalheFatura from './DetalheFatura'
import Estado from './Estado'

const opcoesEstado = () => [{ valor: '', texto: t('Todas') }, ...Object.entries(estadosVenda).map(([valor, { texto }]) => ({ valor, texto: t(texto) }))]

export default function Faturas() {
  const router = useRouter()
  // a venda escolhida fica no endereco
  const escolhida = Number(useSearchParams().get('venda')) || null
  const [filtros, setFiltros] = useState<FiltrosVenda>({ status: '', pesquisa: '', inicio: '', fim: '', pagina: 1 })
  const [versao, setVersao] = useState(0)
  const [dados, setDados] = useState<PaginaVendas | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    const espera = setTimeout(() => {
      listarVendas(filtros)
        .then((d) => { if (ativo) { setDados(d); setErro('') } })
        .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as vendas.')))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [filtros, versao])

  const filtrar = (campos: Partial<FiltrosVenda>) => setFiltros({ ...filtros, ...campos, pagina: 1 })
  const escolher = (id: number | null) => router.replace(`/dashboard/vendas/faturas${id ? `?venda=${id}` : ''}`, { scroll: false })

  return (
    <div className="h-full lg:flex">
      <section className={`px-4 pb-4 md:p-6 lg:w-1/2 lg:overflow-y-auto ${escolhida ? 'hidden lg:block' : ''}`}>
        <CabecalhoPagina titulo={t('Faturas')} caminho={[t('Vendas'), t('Faturas')]} voltar="/dashboard/vendas">
          <Link href="/dashboard/vendas" className="hidden md:flex items-center gap-2 px-4 py-3 text-sm font-semibold text-white rounded-lg bg-dour hover:bg-[#9a7420]"><Plus size={16} /> {t('Nova venda')}</Link>
        </CabecalhoPagina>

        <div className="grid sm:grid-cols-2 gap-3 mb-5 max-md:flex max-md:gap-2 max-md:mb-3">
          <div className="max-md:flex-1 max-md:min-w-0"><Campo rotulo={t('Pesquisar')} type="search" placeholder={t('Número ou cliente')} value={filtros.pesquisa} onChange={(e) => filtrar({ pesquisa: e.target.value })} /></div>
          <div className="max-md:hidden"><Selecao rotulo={t('Estado')} value={filtros.status} onChange={(e) => filtrar({ status: e.target.value })} opcoes={opcoesEstado()} /></div>
          <Filtros titulo={t('Datas')} icone={Calendar} ativos={Boolean(filtros.inicio || filtros.fim)}>
          <Campo rotulo={t('De')} type="date" value={filtros.inicio} max={filtros.fim || undefined} onChange={(e) => filtrar({ inicio: e.target.value })} />
          <Campo rotulo={t('Até')} type="date" value={filtros.fim} min={filtros.inicio || undefined} onChange={(e) => filtrar({ fim: e.target.value })} />
          </Filtros>
        </div>
        <div className="mb-3 md:hidden"><Fichas rotulo={t('Estado')} opcoes={opcoesEstado()} valor={filtros.status} onMudar={(status) => filtrar({ status })} /></div>

        <Alerta>{erro}</Alerta>
        {!dados && !erro && <Carregando />}
        {dados && (
          <div className="space-y-3">
            {dados.vendas.length === 0 && <p className="text-sm text-gray-500">{t('Nenhuma venda encontrada.')}</p>}
            {dados.vendas.length > 0 && (
              <ul className="px-3.5 caixa-movel md:hidden !py-0">
                {dados.vendas.map((v) => (
                  <li key={v.id} className="border-linha not-last:border-b">
                    <LinhaMovel
                      figura={<Figura><ReceiptText size={20} aria-hidden /></Figura>}
                      titulo={v.numero_venda}
                      nota={`${v.cliente ?? t('Sem cliente')}, ${formatarRecente(v.data_venda)}`}
                      valor={formatarKz(v.total)}
                      porBaixo={<Estado estado={v.status} />}
                      onClick={() => escolher(v.id)}
                    />
                  </li>
                ))}
              </ul>
            )}
            {dados.vendas.map((v) => (
              <Cartao key={v.id} selecionado={v.id === escolhida} onClick={() => escolher(v.id)} className="w-full max-md:hidden">
                <span className="flex items-center justify-between gap-3 mb-1">
                  <span className="text-sm font-bold text-gray-900 break-all">{v.numero_venda}</span>
                  <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{formatarKz(v.total)}</span>
                </span>
                <span className={`flex items-center justify-between gap-3 text-xs ${v.id === escolhida ? 'text-gray-900' : 'text-gray-700'}`}>
                  <span>{v.cliente ?? t('Sem cliente')}, {formatarData(v.data_venda)}</span>
                  <Estado estado={v.status} />
                </span>
              </Cartao>
            ))}
            <Paginacao pagina={dados.pagina} total={dados.totalPaginas} onMudar={(pagina) => setFiltros({ ...filtros, pagina })} />
          </div>
        )}
      </section>

      <section className={`px-4 pb-4 md:p-6 bg-cizento max-md:bg-branco min-h-full lg:w-1/2 lg:overflow-y-auto ${escolhida ? '' : 'hidden lg:block'}`}>
        {escolhida ? (
          <>
            <Topo titulo={t('Venda')} voltar={() => escolher(null)} />
            <Botao variante="claro" onClick={() => escolher(null)} className="mb-5 max-md:hidden lg:hidden">{t('Voltar à lista')}</Botao>
            <DetalheFatura key={escolhida} id={escolhida} onMudou={() => setVersao((v) => v + 1)} />
          </>
        ) : (
          <p className="text-sm text-gray-600">{t('Escolhe uma venda para ver os detalhes.')}</p>
        )}
      </section>
    </div>
  )
}
