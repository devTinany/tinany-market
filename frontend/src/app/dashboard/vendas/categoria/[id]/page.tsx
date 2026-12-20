'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Campo from '@/components/ui/Campo'
import AcoesVenda from '@/components/vendas/AcoesVenda'
import GrelhaProdutos from '@/components/vendas/GrelhaProdutos'
import { listarCategorias } from '@/services/categorias'

export default function CategoriaPage() {
  const { id } = useParams<{ id: string }>()
  const [nome, setNome] = useState(id === 'nenhuma' ? 'Sem categoria' : 'Produtos')
  const [pesquisa, setPesquisa] = useState('')
  const termo = pesquisa.trim()

  useEffect(() => {
    let ativo = true
    listarCategorias()
      .then((lista) => {
        const categoria = lista.find((c) => String(c.id) === id)
        if (ativo && categoria) setNome(categoria.nome)
      })
      .catch(() => {})
    return () => { ativo = false }
  }, [id])

  return (
    <div className="p-6">
      <CabecalhoPagina titulo={nome} caminho={['Vendas', 'Categorias', nome]} voltar="/dashboard/vendas"><AcoesVenda /></CabecalhoPagina>
      <div className="space-y-6">
        <div className="max-w-md">
          <Campo rotulo="Pesquisar nesta categoria" type="search" placeholder="Nome do produto" value={pesquisa} onChange={(e) => setPesquisa(e.target.value)} />
        </div>
        <GrelhaProdutos key={`${id}-${termo}`} nome={termo} categoriaId={id} />
      </div>
    </div>
  )
}
