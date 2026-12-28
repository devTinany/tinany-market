'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import ListaCategorias from '@/components/produtos/ListaCategorias'
import ListaFornecedores from '@/components/produtos/ListaFornecedores'
import ListaProdutos from '@/components/produtos/ListaProdutos'
import PrevisaoStock from '@/components/produtos/PrevisaoStock'
import Alerta from '@/components/ui/Alerta'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Carregando from '@/components/ui/Carregando'
import Separadores from '@/components/ui/Separadores'
import { useAuth } from '@/context/AuthContext'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { listarCategorias } from '@/services/categorias'
import { listarFornecedores } from '@/services/fornecedores'
import type { Categoria, Fornecedor } from '@/types'

const separadores = ['Produtos', 'Previsão', 'Categorias', 'Fornecedores'] as const

function Produtos() {
  const parametros = useSearchParams()
  const pesquisa = parametros.get('pesquisa') ?? ''
  const { usuario } = useAuth()
  const podeEditar = usuario?.tipo === 'admin'
  const [separador, setSeparador] = useState<(typeof separadores)[number]>(parametros.get('ver') === 'previsao' ? 'Previsão' : 'Produtos')
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [erro, setErro] = useState('')
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true
    Promise.all([listarCategorias(), listarFornecedores()])
      .then(([c, f]) => {
        if (!ativo) return
        setCategorias(c)
        setFornecedores(f)
        setErro('')
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar categorias e fornecedores.')))
    return () => { ativo = false }
  }, [versao])

  const atualizar = () => setVersao((v) => v + 1)

  return (
    <div className="px-4 pb-4 md:p-6">
      <CabecalhoPagina titulo={t(separador)} caminho={separador === 'Produtos' ? [t('Produtos')] : [t('Produtos'), t(separador)]} voltar="/dashboard" />
      <div className="space-y-4 md:space-y-6">
        <Separadores itens={separadores} ativo={separador} onMudar={setSeparador} />
        <Alerta>{erro}</Alerta>
        {separador === 'Produtos' && <ListaProdutos key={pesquisa} pesquisa={pesquisa} categorias={categorias} fornecedores={fornecedores} podeEditar={podeEditar} onMudou={atualizar} />}
        {separador === 'Previsão' && <PrevisaoStock verCusto={podeEditar} />}
        {separador === 'Categorias' && <ListaCategorias categorias={categorias} podeEditar={podeEditar} onMudou={atualizar} />}
        {separador === 'Fornecedores' && <ListaFornecedores fornecedores={fornecedores} podeEditar={podeEditar} onMudou={atualizar} />}
      </div>
    </div>
  )
}

export default function ProdutosPage() {
  return <Suspense fallback={<Carregando />}><Produtos /></Suspense>
}
