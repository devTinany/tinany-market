'use client'

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ouLocal, ouvirRede, temRede } from '@/lib/rede'
import * as local from '@/lib/semRede'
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
  // sem internet: o carrinho a cobrar, e a venda que fica guardada no aparelho
  prepararSemRede: () => Carrinho
  venderSemRede: (carrinho: Carrinho, pagamentos: local.Pagamento[]) => number
  encomendar: (dados: Omit<DadosEncomenda, 'total'>) => Promise<number>
  atualizarCaixa: () => Promise<void>
}

const VendasContext = createContext<VendasContextType | undefined>(undefined)

// leva para o servidor o carrinho que se mexeu sem internet; devolve o que nao entrou
async function levarCarrinho() {
  const guardado = local.carrinhoGuardado()
  if (!guardado) return ''
  let erro = ''
  await vendas.limparCarrinho()
  for (const item of guardado.itens) {
    try {
      await vendas.adicionarAoCarrinho(item.produto_id, item.quantidade)
    } catch (e) {
      if (!temRede()) throw e
      erro = `${item.nome}: ${mensagemErro(e, 'Não foi possível adicionar o produto.')}`
    }
  }
  local.esquecerCarrinho()
  return erro
}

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

  function guardarLocal(novo: Carrinho) {
    local.guardarCarrinho(novo)
    return novo
  }

  // um pedido de cada vez, para os cliques rapidos nao se trocarem
  function executar(pedido: () => Promise<Carrinho>, semRede: (carrinho: Carrinho) => Carrinho) {
    fila.current = fila.current.then(async () => {
      try {
        guardar(await ouLocal(pedido, () => guardarLocal(semRede(local.semPromocoes(atual.current)))))
        setErro('')
      } catch (e) {
        setErro(mensagemErro(e, 'Não foi possível atualizar o carrinho.'))
      }
    })
  }

  // ao abrir, e sempre que a internet cai ou volta
  useEffect(() => {
    let ativo = true
    const carregar = () => {
      fila.current = fila.current.then(async () => {
        if (!ativo) return
        try {
          const [c, cx, p, aviso] = await ouLocal(
            async () => {
              const aviso = await levarCarrinho()
              const [c, cx, p] = await Promise.all([vendas.buscarCarrinho(), meuCaixa(), minhasPermissoes()])
              local.guardarConta(p, cx)
              local.atualizarGuardada()
              return [c, cx, p, aviso] as const
            },
            () => {
              const conta = local.contaGuardada()
              return [local.carrinhoGuardado() ?? local.semPromocoes(atual.current), conta.caixa, conta.permissoes, ''] as const
            },
          )
          if (!ativo) return
          guardar(c)
          setCaixa(cx)
          setPermissoes(p)
          setErro(aviso)
        } catch (e) {
          if (ativo) setErro(mensagemErro(e, 'Não foi possível carregar a venda.'))
        }
      })
    }
    carregar()
    const parar = ouvirRede(carregar)
    return () => {
      ativo = false
      parar()
    }
  }, [])

  // entra na mesma fila dos cliques; o erro vai para quem leu o codigo
  const lerCodigo = useCallback((codigo: string) => {
    const pedido = fila.current.then(async () => {
      const { nome, carrinho } = await ouLocal(
        () => vendas.adicionarPorCodigo(codigo),
        () => {
          const lido = local.porNoCarrinho(atual.current, (p) => p.codigo_barras === codigo, `nenhum produto com o código ${codigo}`)
          guardarLocal(lido.carrinho)
          return lido
        },
      )
      guardar(carrinho)
      setErro('')
      return nome
    })
    fila.current = pedido.then(() => {}, () => {})
    return pedido
  }, [])

  async function atualizarCaixa() {
    const novo = await meuCaixa()
    setCaixa(novo)
    local.guardarConta(permissoes, novo)
  }

  function retirar(produtoId: number, tudo = false) {
    const ficam = () => {
      const item = atual.current.itens.find((i) => i.produto_id === produtoId)
      return tudo || !item ? 0 : item.quantidade - 1
    }
    executar(() => vendas.mudarQuantidade(produtoId, ficam()), ({ itens }) => {
      const quantidade = ficam()
      return local.semPromocoes({ itens: itens.map((i) => (i.produto_id === produtoId ? { ...i, quantidade } : i)).filter((i) => i.quantidade > 0) })
    })
  }

  function limpar() {
    setCliente(null)
    executar(vendas.limparCarrinho, () => vazio)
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
      if (temRede()) await vendas.buscarCarrinho().then(guardar).catch(() => {})
      throw e
    }
  }

  // devolve o id da venda, ou null se falhar
  async function finalizar() {
    try {
      return await fechar((total) => vendas.finalizarVenda(cliente?.id ?? null, total, atual.current.itens))
    } catch (e) {
      // sem internet a venda segue pelo aparelho
      setErro(temRede() ? mensagemErro(e, 'Não foi possível finalizar a venda.') : '')
      return null
    }
  }

  function venderSemRede(vendido: Carrinho, pagamentos: local.Pagamento[]) {
    const troco = local.guardarVenda(vendido, cliente?.id ?? null, pagamentos)
    limpar()
    // a internet pode ter voltado enquanto se cobrava
    if (temRede()) local.enviarVendas(false)
    return troco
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
        adicionar: (id) => executar(() => vendas.adicionarAoCarrinho(id), (c) => local.porNoCarrinho(c, (p) => p.id === id, 'produto não encontrado').carrinho),
        lerCodigo,
        retirar,
        limpar,
        finalizar,
        prepararSemRede: () => local.semPromocoes(atual.current),
        venderSemRede,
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
