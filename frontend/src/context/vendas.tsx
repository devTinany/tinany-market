'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { mensagemErro } from '@/services/api'
import { minhasPermissoes } from '@/services/auth'
import { meuCaixa } from '@/services/caixa'
import { criarEncomenda } from '@/services/encomendas'
import * as vendas from '@/services/vendas'
import type { Carrinho, Cliente, DadosEncomenda, DetalheCaixa } from '@/types'

const vazio: Carrinho = { itens: [], subtotal: 0, desconto: 0, total: 0 }

interface VendasContextType {
  carrinho: Carrinho
  cliente: Cliente | null
  // undefined enquanto nao se sabe
  caixa: DetalheCaixa | null | undefined
  erro: string
  pode: (permissao: string) => boolean
  escolherCliente: (cliente: Cliente | null) => void
  adicionar: (produtoId: number) => void
  // devolve o nome do produto lido
  lerCodigo: (codigo: string) => Promise<string>
  retirar: (produtoId: number, tudo?: boolean) => void
  limpar: () => void
  finalizar: () => Promise<number | null>
  encomendar: (dados: Omit<DadosEncomenda, 'total'>) => Promise<number>
  atualizarCaixa: () => Promise<void>
}

const VendasContext = createContext<VendasContextType | undefined>(undefined)

export function VendasProvider({ children }: { children: ReactNode }) {
  const [carrinho, setCarrinho] = useState(vazio)
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [caixa, setCaixa] = useState<DetalheCaixa | null>()
  const [permissoes, setPermissoes] = useState<string[]>([])
  const [erro, setErro] = useState('')
  const atual = useRef(vazio)
  const fila = useRef<Promise<void>>(Promise.resolve())

  function guardar(novo: Carrinho) {
    atual.current = novo
    setCarrinho(novo)
  }

  // um pedido de cada vez, para os cliques rapidos nao se trocarem
  function executar(pedido: () => Promise<Carrinho>) {
    fila.current = fila.current.then(async () => {
      try {
        guardar(await pedido())
        setErro('')
      } catch (e) {
        setErro(mensagemErro(e, 'Não foi possível atualizar o carrinho.'))
      }
    })
  }

  useEffect(() => {
    let ativo = true
    Promise.all([vendas.buscarCarrinho(), meuCaixa(), minhasPermissoes()])
      .then(([c, cx, p]) => {
        if (!ativo) return
        guardar(c)
        setCaixa(cx)
        setPermissoes(p)
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar a venda.')))
    return () => { ativo = false }
  }, [])

  // entra na mesma fila dos cliques; o erro vai para quem leu o codigo
  const lerCodigo = useCallback((codigo: string) => {
    const pedido = fila.current.then(async () => {
      const { nome, carrinho } = await vendas.adicionarPorCodigo(codigo)
      guardar(carrinho)
      setErro('')
      return nome
    })
    fila.current = pedido.then(() => {}, () => {})
    return pedido
  }, [])

  async function atualizarCaixa() {
    setCaixa(await meuCaixa())
  }

  function retirar(produtoId: number, tudo = false) {
    executar(async () => {
      const item = atual.current.itens.find((i) => i.produto_id === produtoId)
      return vendas.mudarQuantidade(produtoId, tudo || !item ? 0 : item.quantidade - 1)
    })
  }

  async function fechar(gravar: (total: number) => Promise<number>) {
    await fila.current
    try {
      const id = await gravar(atual.current.total)
      guardar(vazio)
      setCliente(null)
      setErro('')
      return id
    } catch (e) {
      // mostra os precos e o stock de agora
      await vendas.buscarCarrinho().then(guardar).catch(() => {})
      throw e
    }
  }

  // devolve o id da venda, ou null se falhar
  async function finalizar() {
    try {
      return await fechar((total) => vendas.finalizarVenda(cliente?.id ?? null, total, atual.current.itens))
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível finalizar a venda.'))
      return null
    }
  }

  return (
    <VendasContext.Provider
      value={{
        carrinho,
        cliente,
        caixa,
        erro,
        pode: (permissao) => permissoes.includes(permissao),
        escolherCliente: setCliente,
        adicionar: (id) => executar(() => vendas.adicionarAoCarrinho(id)),
        lerCodigo,
        retirar,
        limpar: () => { setCliente(null); executar(vendas.limparCarrinho) },
        finalizar,
        encomendar: (dados) => fechar((total) => criarEncomenda({ ...dados, total }, atual.current.itens)),
        atualizarCaixa,
      }}
    >
      {children}
    </VendasContext.Provider>
  )
}

export function useVendas() {
  const context = useContext(VendasContext)
  if (!context) throw new Error('useVendas deve ser usado dentro de VendasProvider')
  return context
}
