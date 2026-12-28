'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Foto from '@/components/ui/Foto'
import Paginacao from '@/components/ui/Paginacao'
import { useVendas } from '@/context/vendas'
import { ouLocal, useRede } from '@/lib/rede'
import { pesquisarGuardados } from '@/lib/semRede'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { pesquisarProdutos } from '@/services/produtos'
import type { PaginaProdutos } from '@/types'

interface GrelhaProdutosProps {
  nome: string
  categoriaId: string
}

// quem usa deve mudar a key quando mudam os filtros, para voltar a pagina 1
export default function GrelhaProdutos({ nome, categoriaId }: GrelhaProdutosProps) {
  const { carrinho, erro: erroCarrinho, adicionar, pode } = useVendas()
  const rede = useRede()
  const [pagina, setPagina] = useState(1)
  const [dados, setDados] = useState<PaginaProdutos | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    const espera = setTimeout(() => {
      const filtros = { nome, categoria_id: categoriaId, situacao: '', ordenar: 'nome_asc', pagina, limite: 24 }
      ouLocal(() => pesquisarProdutos(filtros), () => pesquisarGuardados(filtros))
        .then((d) => { if (ativo) { setDados(d); setErro('') } })
        .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar os produtos.')))
    }, 200)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [nome, categoriaId, pagina, rede])

  if (erro) return <Alerta>{erro}</Alerta>
  if (!dados) return <Carregando />

  return (
    <div className="space-y-5">
      <Alerta>{erroCarrinho}</Alerta>
      {dados.produtos.length === 0 && <p className="text-sm text-gray-500">{t('Nenhum produto encontrado.')}</p>}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 max-md:gap-2.5">
        {dados.produtos.map((p) => {
          const noCarrinho = carrinho.itens.find((i) => i.produto_id === p.id)?.quantidade ?? 0
          return (
            <Cartao
              key={p.id}
              selecionado={noCarrinho > 0}
              desativado={!pode('vendas.criar') || noCarrinho >= p.estoque}
              onClick={() => adicionar(p.id)}
              className="relative flex flex-col items-center gap-2 text-center max-md:items-stretch max-md:text-left max-md:gap-1"
            >
              <span className="max-md:flex max-md:justify-center max-md:mb-1 max-md:rounded-[10px] max-md:bg-cizento"><Foto imagem={p.imagem} tamanho={88} /></span>
              {noCarrinho > 0 && <span aria-hidden className="absolute flex items-center justify-center h-[26px] min-w-[26px] px-1.5 text-sm font-bold rounded-full top-2 right-2 bg-dour text-[#1a1a1a] md:hidden">{noCarrinho}</span>}
              <span className="text-sm font-bold text-center text-gray-900 max-md:flex-1 max-md:text-left">{p.nome}</span>
              <span className={`text-xs ${noCarrinho > 0 ? 'text-gray-900' : 'text-gray-600'}`}>
                {p.estoque === 0 ? t('Esgotado') : noCarrinho > 0 ? t('{n} no carrinho', { n: noCarrinho }) : t('{n} em stock', { n: p.estoque })}
              </span>
              <span className={`font-bold ${noCarrinho > 0 ? 'text-gray-900' : 'text-dourado'}`}>{formatarKz(p.preco)}</span>
            </Cartao>
          )
        })}
      </div>
      <Paginacao pagina={dados.pagina} total={dados.totalPaginas} onMudar={setPagina} />
    </div>
  )
}
