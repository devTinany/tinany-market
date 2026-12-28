'use client'

import { useEffect, useState } from 'react'
import { Boxes, Download, Upload } from 'lucide-react'
import AcoesLinha from '@/components/ui/AcoesLinha'
import Alerta from '@/components/ui/Alerta'
import BotaoNovo from '@/components/ui/BotaoNovo'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Confirmar from '@/components/ui/Confirmar'
import Etiqueta from '@/components/ui/Etiqueta'
import Filtros from '@/components/ui/Filtros'
import Foto from '@/components/ui/Foto'
import Modal from '@/components/ui/Modal'
import Paginacao from '@/components/ui/Paginacao'
import PainelLateral from '@/components/ui/PainelLateral'
import Selecao from '@/components/ui/Selecao'
import Tabela, { type Coluna } from '@/components/ui/Tabela'
import { descarregar, escreverExcel } from '@/lib/excel'
import { linhasDosProdutos, titulos } from '@/lib/folhaProdutos'
import { formatarKz } from '@/lib/formatos'
import { contar, t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { eliminarProduto, listarProdutos, pesquisarProdutos } from '@/services/produtos'
import type { Categoria, FiltrosProduto, Fornecedor, PaginaProdutos, Produto } from '@/types'
import FichaProduto from './FichaProduto'
import FormProduto from './FormProduto'
import ImportarProdutos from './ImportarProdutos'
import StockProduto from './StockProduto'

function estadoStock(p: Produto) {
  if (p.estoque === 0) return { texto: t('Esgotado'), cor: 'bg-red-100 text-red-700' }
  if (p.estoque <= p.estoque_minimo) return { texto: t('Baixo'), cor: 'bg-amber-100 text-amber-800' }
  return { texto: t('Normal'), cor: 'bg-green-100 text-green-800' }
}

interface ListaProdutosProps {
  categorias: Categoria[]
  fornecedores: Fornecedor[]
  podeEditar: boolean
  pesquisa: string
  onMudou: () => void
}

export default function ListaProdutos({ categorias, fornecedores, podeEditar, pesquisa, onMudou }: ListaProdutosProps) {
  const [filtros, setFiltros] = useState<FiltrosProduto>({ nome: pesquisa, categoria_id: '', situacao: '', ordenar: 'nome_asc', pagina: 1 })
  const [versao, setVersao] = useState(0)
  const [dados, setDados] = useState<PaginaProdutos | null>(null)
  const [erro, setErro] = useState('')
  const [form, setForm] = useState<{ aberto: boolean; produto: Produto | null }>({ aberto: false, produto: null })
  const [ficha, setFicha] = useState<Produto | null>(null)
  const [stock, setStock] = useState<Produto | null>(null)
  const [aImportar, setAImportar] = useState(false)
  const [aExportar, setAExportar] = useState(false)
  const [aEliminar, setAEliminar] = useState<Produto | null>(null)

  useEffect(() => {
    let ativo = true
    // espera um pouco para nao pedir a cada letra
    const espera = setTimeout(async () => {
      try {
        const pagina = await pesquisarProdutos(filtros)
        if (!ativo) return
        // a ultima pagina pode ter ficado vazia
        if (pagina.produtos.length === 0 && filtros.pagina > 1) {
          setFiltros((f) => ({ ...f, pagina: Math.max(1, pagina.totalPaginas) }))
          return
        }
        setDados(pagina)
        setErro('')
      } catch (e) {
        if (ativo) setErro(mensagemErro(e, 'Não foi possível carregar os produtos.'))
      }
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [filtros, versao])

  const filtrar = (campo: 'nome' | 'categoria_id' | 'situacao' | 'ordenar') => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFiltros({ ...filtros, [campo]: e.target.value, pagina: 1 })

  async function exportar() {
    setAExportar(true)
    try {
      const produtos = (await listarProdutos()).sort((a, b) => a.nome.localeCompare(b.nome))
      descarregar(escreverExcel(titulos(podeEditar), linhasDosProdutos(produtos, podeEditar), t('Produtos')), `produtos-${new Date().toLocaleDateString('sv')}.xlsx`)
      setErro('')
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível exportar os produtos.'))
    } finally {
      setAExportar(false)
    }
  }

  function atualizar() {
    setVersao((v) => v + 1)
    onMudou()
  }

  const colunas: Coluna<Produto>[] = [
    {
      titulo: t('Produto'),
      mostrar: (p) => (
        <div className="flex items-center gap-3 min-w-44">
          <Foto imagem={p.imagem} tamanho={40} />
          <span>
            <span className="block font-semibold">{p.nome}</span>
            {p.codigo_barras && <span className="block text-xs text-gray-600">{p.codigo_barras}</span>}
          </span>
        </div>
      ),
    },
    { titulo: t('Categoria'), mostrar: (p) => p.categoria_nome ?? t('Sem categoria') },
    { titulo: t('Preço'), direita: true, mostrar: (p) => <span className="whitespace-nowrap">{formatarKz(p.preco)}</span> },
    {
      titulo: t('Stock'),
      direita: true,
      mostrar: (p) => (
        <span className="inline-flex items-center gap-2">
          {p.estoque}
          <span className={`px-2 py-0.5 text-xs rounded-full ${estadoStock(p).cor}`}>{estadoStock(p).texto}</span>
        </span>
      ),
    },
    {
      titulo: t('Ações'),
      direita: true,
      mostrar: (p) => (
        <div className="flex justify-end gap-1">
          <button type="button" onClick={() => setStock(p)} aria-label={t('Stock de {nome}', { nome: p.nome })} title={t('Stock')} className="p-2 rounded-lg hover:bg-white"><Boxes size={16} /></button>
          {podeEditar && <AcoesLinha nome={p.nome} onEditar={() => setForm({ aberto: true, produto: p })} onEliminar={() => setAEliminar(p)} />}
        </div>
      ),
    },
  ]

  return (
    <section className="space-y-4">
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end max-md:flex max-md:gap-2">
        <div className="max-md:flex-1 max-md:min-w-0"><Campo rotulo={t('Pesquisar')} type="search" placeholder={t('Nome ou código de barras')} value={filtros.nome} onChange={filtrar('nome')} /></div>
        <Filtros titulo={t('Filtros')} ativos={Boolean(filtros.categoria_id || filtros.situacao) || filtros.ordenar !== 'nome_asc'}>
        <Selecao rotulo={t('Categoria')} value={filtros.categoria_id} onChange={filtrar('categoria_id')} opcoes={[{ valor: '', texto: t('Todas') }, ...categorias.map((c) => ({ valor: c.id, texto: c.nome }))]} />
        <Selecao rotulo={t('Stock')} value={filtros.situacao} onChange={filtrar('situacao')} opcoes={[{ valor: '', texto: t('Todos') }, { valor: 'baixo', texto: t('Baixo') }, { valor: 'esgotado', texto: t('Esgotado') }]} />
        <Selecao
          rotulo={t('Ordenar')}
          value={filtros.ordenar}
          onChange={filtrar('ordenar')}
          opcoes={[
            { valor: 'nome_asc', texto: t('Nome (A-Z)') }, { valor: 'nome_desc', texto: t('Nome (Z-A)') },
            { valor: 'preco_asc', texto: t('Preço mais baixo') }, { valor: 'preco_desc', texto: t('Preço mais alto') },
            { valor: 'estoque_asc', texto: t('Menos stock') }, { valor: 'estoque_desc', texto: t('Mais stock') },
          ]}
        />
        </Filtros>
        {podeEditar && <BotaoNovo onClick={() => setForm({ aberto: true, produto: null })}>{t('Novo produto')}</BotaoNovo>}
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-dourado">
        {podeEditar && <button type="button" onClick={() => setAImportar(true)} className="flex items-center gap-2 py-1 hover:underline"><Upload size={16} aria-hidden /> {t('Importar do Excel')}</button>}
        <button type="button" onClick={exportar} disabled={aExportar} className="flex items-center gap-2 py-1 hover:underline disabled:opacity-50"><Download size={16} aria-hidden /> {t('Exportar para Excel')}</button>
      </div>

      <Alerta>{erro}</Alerta>
      {!dados && !erro && <Carregando />}
      {dados && (
        <Cartao>
          <Tabela colunas={colunas} linhas={dados.produtos} chave={(p) => p.id} vazio={t('Nenhum produto encontrado')}
            movel={(p) => ({
              figura: <Foto imagem={p.imagem} tamanho={42} />,
              titulo: p.nome,
              nota: p.categoria_nome ?? t('Sem categoria'),
              valor: formatarKz(p.preco),
              porBaixo: p.estoque > p.estoque_minimo
                ? t('{n} em stock', { n: p.estoque })
                : <Etiqueta texto={p.estoque === 0 ? 'Esgotado' : t('Restam {n}', { n: p.estoque })} cor={estadoStock(p).cor} />,
              onClick: () => setFicha(p),
            })}
          />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-gray-600">
            <span>{contar(dados.total, '{n} produto', '{n} produtos')}</span>
            <Paginacao pagina={dados.pagina} total={dados.totalPaginas} onMudar={(pagina) => setFiltros({ ...filtros, pagina })} />
          </div>
        </Cartao>
      )}

      <Modal aberto={ficha !== null} titulo={ficha?.nome ?? ''} onFechar={() => setFicha(null)}>
        {ficha && (
          <FichaProduto
            produto={ficha}
            estado={estadoStock(ficha)}
            podeEditar={podeEditar}
            onStock={() => { setFicha(null); setStock(ficha) }}
            onEditar={() => { setFicha(null); setForm({ aberto: true, produto: ficha }) }}
            onEliminar={() => { setFicha(null); setAEliminar(ficha) }}
          />
        )}
      </Modal>
      <Modal aberto={form.aberto} titulo={form.produto ? t('Editar produto') : t('Novo produto')} onFechar={() => setForm({ aberto: false, produto: null })}>
        <FormProduto
          produto={form.produto}
          categorias={categorias}
          fornecedores={fornecedores}
          onGuardado={() => { setForm({ aberto: false, produto: null }); atualizar() }}
        />
      </Modal>

      <Modal aberto={aImportar} titulo={t('Importar produtos')} onFechar={() => setAImportar(false)}>
        <ImportarProdutos onImportado={atualizar} />
      </Modal>

      <PainelLateral aberto={stock !== null} titulo={t('Stock')} onFechar={() => setStock(null)}>
        {stock && <StockProduto produto={stock} podeEditar={podeEditar} onMudou={atualizar} />}
      </PainelLateral>

      <Confirmar
        aberto={aEliminar !== null}
        titulo={t('Eliminar produto')}
        texto={t('Eliminar "{nome}"? O histórico de stock dele também é apagado.', { nome: aEliminar?.nome ?? '' })}
        onConfirmar={async () => { if (aEliminar) { await eliminarProduto(aEliminar.id); atualizar() } }}
        onFechar={() => setAEliminar(null)}
      />
    </section>
  )
}
