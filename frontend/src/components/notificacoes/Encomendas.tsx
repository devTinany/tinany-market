'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Etiqueta from '@/components/ui/Etiqueta'
import Fichas from '@/components/ui/Fichas'
import Paginacao from '@/components/ui/Paginacao'
import Selecao from '@/components/ui/Selecao'
import { estadosEncomenda } from '@/lib/encomendas'
import { formatarData, formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { minhasPermissoes } from '@/services/auth'
import { listarEncomendas } from '@/services/encomendas'
import type { PaginaEncomendas } from '@/types'
import DetalheEncomenda from './DetalheEncomenda'

const opcoesEstado = () => [{ valor: '', texto: t('Todas') }, ...Object.entries(estadosEncomenda).map(([valor, { texto }]) => ({ valor, texto: t(texto) }))]

export default function Encomendas() {
  const router = useRouter()
  // a encomenda escolhida fica no endereco
  const escolhida = Number(useSearchParams().get('encomenda')) || null
  const [filtros, setFiltros] = useState({ estado: '', pesquisa: '', pagina: 1 })
  const [versao, setVersao] = useState(0)
  const [dados, setDados] = useState<PaginaEncomendas | null>(null)
  const [podeGerir, setPodeGerir] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    minhasPermissoes()
      .then((p) => ativo && setPodeGerir(p.includes('vendas.criar')))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as permissões.')))
    return () => { ativo = false }
  }, [])

  useEffect(() => {
    let ativo = true
    const espera = setTimeout(() => {
      listarEncomendas(filtros)
        .then((d) => { if (ativo) { setDados(d); setErro('') } })
        .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as encomendas.')))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [filtros, versao])

  const escolher = (id: number | null) =>
    router.replace(`/dashboard/notificacoes?ver=Encomendas${id ? `&encomenda=${id}` : ''}`, { scroll: false })

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2 [&>*]:min-w-0">
      <section className={`space-y-4 ${escolhida ? 'hidden lg:block' : ''}`}>
        <p className="text-sm text-gray-600">{t('Para criar uma encomenda, põe os produtos no carrinho da venda e escolhe "Guardar como encomenda".')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo={t('Pesquisar')} type="search" placeholder={t('Número ou cliente')} value={filtros.pesquisa} onChange={(e) => setFiltros({ ...filtros, pesquisa: e.target.value, pagina: 1 })} />
          <div className="max-md:hidden"><Selecao rotulo={t('Estado')} value={filtros.estado} onChange={(e) => setFiltros({ ...filtros, estado: e.target.value, pagina: 1 })} opcoes={opcoesEstado()} /></div>
        </div>
        <Fichas rotulo={t('Estado')} opcoes={opcoesEstado()} valor={filtros.estado} onMudar={(estado) => setFiltros({ ...filtros, estado, pagina: 1 })} />
        <Alerta>{erro}</Alerta>
        {!dados && !erro && <Carregando />}
        {dados?.encomendas.length === 0 && <p className="text-sm text-gray-600">{t('Nenhuma encomenda encontrada.')}</p>}
        {dados?.encomendas.map((e) => (
          <Cartao key={e.id} selecionado={e.id === escolhida} onClick={() => escolher(e.id)} className="w-full">
            <span className="flex items-center justify-between gap-3 mb-1">
              <span className="min-w-0 text-sm font-bold text-gray-900 truncate">{e.cliente_nome}</span>
              <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{formatarKz(e.total)}</span>
            </span>
            <span className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-900">
              <span>{e.data_previsao ? t('Entrega: {data}', { data: formatarData(e.data_previsao) }) : t('Sem data de entrega')}</span>
              <span className="flex gap-2">
                {Boolean(e.atrasada) && <Etiqueta texto="Atrasada" cor="bg-red-100 text-red-700" />}
                <Etiqueta {...estadosEncomenda[e.estado]} />
              </span>
            </span>
          </Cartao>
        ))}
        {dados && <Paginacao pagina={dados.pagina} total={dados.totalPaginas} onMudar={(pagina) => setFiltros({ ...filtros, pagina })} />}
      </section>

      {escolhida ? (
        <section>
          <Botao variante="secundario" onClick={() => escolher(null)} className="mb-4 lg:hidden">{t('Voltar à lista')}</Botao>
          <DetalheEncomenda key={escolhida} id={escolhida} podeGerir={podeGerir} onMudou={() => setVersao((v) => v + 1)} />
        </section>
      ) : (
        <p className="hidden text-sm text-gray-600 lg:block">{t('Escolhe uma encomenda para ver os detalhes.')}</p>
      )}
    </div>
  )
}
