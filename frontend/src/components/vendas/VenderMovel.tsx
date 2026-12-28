'use client'

import { useState } from 'react'
import Topo from '@/components/layout/Topo'
import Alerta from '@/components/ui/Alerta'
import Fichas from '@/components/ui/Fichas'
import { t } from '@/lib/idioma'
import AcoesVenda from './AcoesVenda'
import GrelhaProdutos from './GrelhaProdutos'
import PesquisaVenda from './PesquisaVenda'

interface VenderMovelProps {
  categorias: { id: string; nome: string }[] | null
  erro: string
}

// no telemovel vende-se tudo na mesma pagina, sem abrir cada categoria
export default function VenderMovel({ categorias, erro }: VenderMovelProps) {
  const [pesquisa, setPesquisa] = useState('')
  const [categoria, setCategoria] = useState('')
  const termo = pesquisa.trim()

  return (
    <div className="px-4 pb-16">
      <Topo titulo={t('Nova venda')} />
      <div className="space-y-3">
        <AcoesVenda />
        <PesquisaVenda rotulo={t('Pesquisar em todos os produtos')} valor={pesquisa} onMudar={setPesquisa} />
        <Alerta>{erro}</Alerta>
        <Fichas
          rotulo={t('Categorias')}
          valor={categoria}
          onMudar={setCategoria}
          opcoes={[{ valor: '', texto: t('Todas') }, ...(categorias ?? []).map((c) => ({ valor: c.id, texto: c.nome }))]}
        />
        <GrelhaProdutos key={`${categoria}-${termo}`} nome={termo} categoriaId={categoria} />
      </div>
    </div>
  )
}
