'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Alerta from '@/components/ui/Alerta'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Foto from '@/components/ui/Foto'
import AcoesVenda from '@/components/vendas/AcoesVenda'
import GrelhaProdutos from '@/components/vendas/GrelhaProdutos'
import { mensagemErro } from '@/services/api'
import { listarCategorias } from '@/services/categorias'
import { pesquisarProdutos } from '@/services/produtos'

interface Opcao {
  id: string
  nome: string
  imagem: string | null
  total: number
}

export default function VendasPage() {
  const [categorias, setCategorias] = useState<Opcao[] | null>(null)
  const [pesquisa, setPesquisa] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    const semCategoria = pesquisarProdutos({ nome: '', categoria_id: 'nenhuma', situacao: '', ordenar: 'nome_asc', pagina: 1, limite: 1 })
    Promise.all([listarCategorias(), semCategoria])
      .then(([lista, { total }]) => {
        if (!ativo) return
        const opcoes = lista.map((c) => ({ id: String(c.id), nome: c.nome, imagem: c.imagem, total: c.total_produtos }))
        if (total > 0) opcoes.push({ id: 'nenhuma', nome: 'Sem categoria', imagem: null, total })
        setCategorias(opcoes)
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as categorias.')))
    return () => { ativo = false }
  }, [])

  const termo = pesquisa.trim()

  return (
    <div className="p-6">
      <CabecalhoPagina titulo="Categorias" caminho={['Vendas', 'Categorias']} voltar="/dashboard"><AcoesVenda /></CabecalhoPagina>
      <div className="space-y-6">
        <div className="max-w-md">
          <Campo rotulo="Pesquisar em todos os produtos" type="search" placeholder="Nome do produto" value={pesquisa} onChange={(e) => setPesquisa(e.target.value)} />
        </div>
        <Alerta>{erro}</Alerta>
        {termo && <GrelhaProdutos key={termo} nome={termo} categoriaId="" />}
        {!termo && !categorias && !erro && <Carregando />}
        {!termo && categorias && (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {categorias.map((c) => (
              <Link key={c.id} href={`/dashboard/vendas/categoria/${c.id}`} className="flex flex-col items-center gap-3 p-6 rounded-2xl bg-cizento hover:bg-dour transition-colors text-center">
                <Foto imagem={c.imagem} tamanho={96} />
                <span className="font-bold text-gray-900">{c.nome}</span>
                <span className="text-xs text-gray-700">{c.total} {c.total === 1 ? 'produto' : 'produtos'}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
