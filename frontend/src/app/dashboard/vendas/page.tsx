'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Alerta from '@/components/ui/Alerta'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Carregando from '@/components/ui/Carregando'
import Foto from '@/components/ui/Foto'
import AcoesVenda from '@/components/vendas/AcoesVenda'
import GrelhaProdutos from '@/components/vendas/GrelhaProdutos'
import PesquisaVenda from '@/components/vendas/PesquisaVenda'
import VenderMovel from '@/components/vendas/VenderMovel'
import { contar, t } from '@/lib/idioma'
import { ouLocal, useRede } from '@/lib/rede'
import { lojaGuardada, pesquisarGuardados } from '@/lib/semRede'
import { useTelemovel } from '@/lib/telemovel'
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
  const telemovel = useTelemovel()
  const rede = useRede()
  // sem internet a pagina de cada categoria pode nao abrir, mostra-se aqui mesmo
  const [aqui, setAqui] = useState<Opcao | null>(null)
  const [categorias, setCategorias] = useState<Opcao[] | null>(null)
  const [pesquisa, setPesquisa] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    const filtros = { nome: '', categoria_id: 'nenhuma', situacao: '', ordenar: 'nome_asc', pagina: 1, limite: 1 }
    ouLocal(
      () => Promise.all([listarCategorias(), pesquisarProdutos(filtros)]),
      () => [lojaGuardada().categorias, pesquisarGuardados(filtros)] as const,
    )
      .then(([lista, { total }]) => {
        if (!ativo) return
        const opcoes = lista.map((c) => ({ id: String(c.id), nome: c.nome, imagem: c.imagem, total: c.total_produtos }))
        if (total > 0) opcoes.push({ id: 'nenhuma', nome: t('Sem categoria'), imagem: null, total })
        setCategorias(opcoes)
        setErro('')
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as categorias.')))
    return () => { ativo = false }
  }, [rede])

  const termo = pesquisa.trim()
  const aberta = rede ? null : aqui
  if (telemovel) return <VenderMovel categorias={categorias} erro={erro} />

  return (
    <div className="px-4 pb-4 md:p-6">
      <CabecalhoPagina titulo={t('Categorias')} caminho={[t('Vendas'), t('Categorias')]} voltar="/dashboard"><AcoesVenda /></CabecalhoPagina>
      <div className="space-y-6">
        <PesquisaVenda rotulo={t('Pesquisar em todos os produtos')} valor={pesquisa} onMudar={setPesquisa} />
        <Alerta>{erro}</Alerta>
        {termo && <GrelhaProdutos key={termo} nome={termo} categoriaId="" />}
        {!termo && !categorias && !erro && <Carregando />}
        {!termo && aberta && (
          <>
            <button type="button" onClick={() => setAqui(null)} className="text-sm font-semibold text-dourado hover:underline">{t('Ver todas as categorias')}</button>
            <h2 className="text-lg font-bold text-gray-900">{aberta.nome}</h2>
            <GrelhaProdutos key={aberta.id} nome="" categoriaId={aberta.id} />
          </>
        )}
        {!termo && !aberta && categorias && (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {categorias.map((c) => (
              <Link key={c.id} href={`/dashboard/vendas/categoria/${c.id}`} onClick={(e) => { if (!rede) { e.preventDefault(); setAqui(c) } }} className="flex flex-col items-center gap-3 p-6 rounded-2xl bg-cizento hover:bg-dour transition-colors text-center">
                <Foto imagem={c.imagem} tamanho={96} />
                <span className="font-bold text-gray-900">{c.nome}</span>
                <span className="text-xs text-gray-700">{contar(c.total, '{n} produto', '{n} produtos')}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
