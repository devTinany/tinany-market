'use client'

import { useEffect, useState } from 'react'
import { Boxes, Plus } from 'lucide-react'
import AcoesLinha from '@/components/ui/AcoesLinha'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Confirmar from '@/components/ui/Confirmar'
import Foto from '@/components/ui/Foto'
import Modal from '@/components/ui/Modal'
import PainelLateral from '@/components/ui/PainelLateral'
import Selecao from '@/components/ui/Selecao'
import Tabela, { type Coluna } from '@/components/ui/Tabela'
import { formatarKz } from '@/lib/formatos'
import { mensagemErro } from '@/services/api'
import { eliminarProduto, pesquisarProdutos } from '@/services/produtos'
import type { Categoria, FiltrosProduto, Fornecedor, PaginaProdutos, Produto } from '@/types'
import FormProduto from './FormProduto'
import StockProduto from './StockProduto'

function estadoStock(p: Produto) {
  if (p.estoque === 0) return { texto: 'Esgotado', cor: 'bg-red-100 text-red-700' }
  if (p.estoque <= p.estoque_minimo) return { texto: 'Baixo', cor: 'bg-amber-100 text-amber-800' }
  return { texto: 'Normal', cor: 'bg-green-100 text-green-800' }
}

interface ListaProdutosProps {
  categorias: Categoria[]
  fornecedores: Fornecedor[]
  podeEditar: boolean
  onMudou: () => void
}

export default function ListaProdutos({ categorias, fornecedores, podeEditar, onMudou }: ListaProdutosProps) {
  const [filtros, setFiltros] = useState<FiltrosProduto>({ nome: '', categoria_id: '', situacao: '', ordenar: 'nome_asc', pagina: 1 })
  const [versao, setVersao] = useState(0)
  const [dados, setDados] = useState<PaginaProdutos | null>(null)
  const [erro, setErro] = useState('')
  const [form, setForm] = useState<{ aberto: boolean; produto: Produto | null }>({ aberto: false, produto: null })
  const [stock, setStock] = useState<Produto | null>(null)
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

  function atualizar() {
    setVersao((v) => v + 1)
    onMudou()
  }

  const colunas: Coluna<Produto>[] = [
    {
      titulo: 'Produto',
      mostrar: (p) => (
        <div className="flex items-center gap-3 min-w-44">
          <Foto imagem={p.imagem} tamanho={40} />
          <span className="font-semibold">{p.nome}</span>
        </div>
      ),
    },
    { titulo: 'Categoria', mostrar: (p) => p.categoria_nome ?? 'Sem categoria' },
    { titulo: 'Preço', direita: true, mostrar: (p) => <span className="whitespace-nowrap">{formatarKz(p.preco)}</span> },
    {
      titulo: 'Stock',
      direita: true,
      mostrar: (p) => (
        <span className="inline-flex items-center gap-2">
          {p.estoque}
          <span className={`px-2 py-0.5 text-xs rounded-full ${estadoStock(p).cor}`}>{estadoStock(p).texto}</span>
        </span>
      ),
    },
    {
      titulo: 'Ações',
      direita: true,
      mostrar: (p) => (
        <div className="flex justify-end gap-1">
          <button type="button" onClick={() => setStock(p)} aria-label={`Stock de ${p.nome}`} title="Stock" className="p-2 rounded-lg hover:bg-white"><Boxes size={16} /></button>
          {podeEditar && <AcoesLinha nome={p.nome} onEditar={() => setForm({ aberto: true, produto: p })} onEliminar={() => setAEliminar(p)} />}
        </div>
      ),
    },
  ]

  return (
    <section className="space-y-4">
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
        <Campo rotulo="Pesquisar" type="search" placeholder="Nome do produto" value={filtros.nome} onChange={filtrar('nome')} />
        <Selecao rotulo="Categoria" value={filtros.categoria_id} onChange={filtrar('categoria_id')} opcoes={[{ valor: '', texto: 'Todas' }, ...categorias.map((c) => ({ valor: c.id, texto: c.nome }))]} />
        <Selecao rotulo="Stock" value={filtros.situacao} onChange={filtrar('situacao')} opcoes={[{ valor: '', texto: 'Todos' }, { valor: 'baixo', texto: 'Baixo' }, { valor: 'esgotado', texto: 'Esgotado' }]} />
        <Selecao
          rotulo="Ordenar"
          value={filtros.ordenar}
          onChange={filtrar('ordenar')}
          opcoes={[
            { valor: 'nome_asc', texto: 'Nome (A-Z)' }, { valor: 'nome_desc', texto: 'Nome (Z-A)' },
            { valor: 'preco_asc', texto: 'Preço mais baixo' }, { valor: 'preco_desc', texto: 'Preço mais alto' },
            { valor: 'estoque_asc', texto: 'Menos stock' }, { valor: 'estoque_desc', texto: 'Mais stock' },
          ]}
        />
        {podeEditar && (
          <Botao onClick={() => setForm({ aberto: true, produto: null })} className="flex items-center justify-center gap-2"><Plus size={16} /> Novo produto</Botao>
        )}
      </div>

      <Alerta>{erro}</Alerta>
      {!dados && !erro && <Carregando />}
      {dados && (
        <Cartao>
          <Tabela colunas={colunas} linhas={dados.produtos} chave={(p) => p.id} vazio="Nenhum produto encontrado" />
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-gray-600">
            <span>{dados.total} {dados.total === 1 ? 'produto' : 'produtos'}</span>
            {dados.totalPaginas > 1 && (
              <div className="flex items-center gap-3">
                <Botao disabled={dados.pagina <= 1} onClick={() => setFiltros({ ...filtros, pagina: dados.pagina - 1 })}>Anterior</Botao>
                <span>{dados.pagina} de {dados.totalPaginas}</span>
                <Botao disabled={dados.pagina >= dados.totalPaginas} onClick={() => setFiltros({ ...filtros, pagina: dados.pagina + 1 })}>Seguinte</Botao>
              </div>
            )}
          </div>
        </Cartao>
      )}

      <Modal aberto={form.aberto} titulo={form.produto ? 'Editar produto' : 'Novo produto'} onFechar={() => setForm({ aberto: false, produto: null })}>
        <FormProduto
          produto={form.produto}
          categorias={categorias}
          fornecedores={fornecedores}
          onGuardado={() => { setForm({ aberto: false, produto: null }); atualizar() }}
        />
      </Modal>

      <PainelLateral aberto={stock !== null} titulo="Stock" onFechar={() => setStock(null)}>
        {stock && <StockProduto produto={stock} podeEditar={podeEditar} onMudou={atualizar} />}
      </PainelLateral>

      <Confirmar
        aberto={aEliminar !== null}
        titulo="Eliminar produto"
        texto={`Eliminar "${aEliminar?.nome ?? ''}"? O histórico de stock dele também é apagado.`}
        onConfirmar={async () => { if (aEliminar) { await eliminarProduto(aEliminar.id); atualizar() } }}
        onFechar={() => setAEliminar(null)}
      />
    </section>
  )
}
