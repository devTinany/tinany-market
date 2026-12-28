'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import AcoesVenda from '@/components/vendas/AcoesVenda'
import GrelhaProdutos from '@/components/vendas/GrelhaProdutos'
import PesquisaVenda from '@/components/vendas/PesquisaVenda'
import { t } from '@/lib/idioma'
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
    <div className="px-4 pb-4 md:p-6">
      <CabecalhoPagina titulo={nome} caminho={[t('Vendas'), t('Categorias'), nome]} voltar="/dashboard/vendas"><AcoesVenda /></CabecalhoPagina>
      <div className="space-y-6">
        <PesquisaVenda rotulo={t('Pesquisar nesta categoria')} valor={pesquisa} onMudar={setPesquisa} />
        <GrelhaProdutos key={`${id}-${termo}`} nome={termo} categoriaId={id} />
      </div>
    </div>
  )
}
