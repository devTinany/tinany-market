import axios from 'axios'
import { useMemo, useSyncExternalStore } from 'react'
import api, { mensagemErro } from '@/services/api'
import { listarCategorias } from '@/services/categorias'
import { buscarLoja } from '@/services/loja'
import { novaChave, tirarPendente } from '@/services/pedidoUnico'
import { listarProdutos } from '@/services/produtos'
import type { Carrinho, Categoria, DetalheCaixa, FiltrosProduto, ItemCarrinho, Metodo, PaginaProdutos, Produto } from '@/types'
import { t, traduzirServidor } from './idioma'
import { ErroLocal, temRede } from './rede'
import { lerUsuario } from './sessao'

// o que fica no aparelho para se poder vender sem internet
type ProdutoGuardado = Pick<Produto, 'id' | 'nome' | 'codigo_barras' | 'preco' | 'estoque' | 'imagem' | 'categoria_id'>
interface LojaGuardada { desde: number; produtos: ProdutoGuardado[]; categorias: Categoria[]; metodos: Metodo[] }
interface ContaGuardada { usuario_id: number; permissoes: string[]; caixa: DetalheCaixa | null }
export interface Pagamento { metodo: Metodo; valor_pago: number }

export interface VendaPorEnviar {
  usuario_id: number
  usuario_nome: string
  chave: string
  // a venda que se tentou fechar e ficou sem resposta
  chave_finalizar: string | null
  feita_em: string
  cliente_id: number | null
  itens: { produto_id: number; quantidade: number; preco_unitario: number }[]
  pagamentos: Pagamento[]
  total: number
  erro?: string
}

const LOJA = 'loja_guardada'
const CONTA = 'conta_guardada'
const CARRINHO = 'carrinho_sem_rede'
const VENDAS = 'vendas_por_enviar'
// o servidor so aceita precos dos ultimos dias
const VELHA = 7 * 24 * 60 * 60 * 1000
const RECENTE = 5 * 60 * 1000

function ler<T>(chave: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(chave) ?? 'null')
  } catch {
    return null
  }
}

function guardar(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor))
    return true
  } catch {
    // memoria do navegador cheia ou desligada
    return false
  }
}

const eu = () => lerUsuario(localStorage.getItem('usuario'))
const semAcentos = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

// --- produtos ---

let aAtualizar = false

export async function atualizarGuardada(jaExiste = true) {
  const atual = jaExiste ? ler<LojaGuardada>(LOJA) : null
  if (aAtualizar || (atual && Date.now() - atual.desde < RECENTE)) return
  aAtualizar = true
  try {
    const [produtos, categorias, { metodos }] = await Promise.all([listarProdutos(), listarCategorias(), buscarLoja()])
    guardar(LOJA, {
      desde: Date.now(),
      metodos,
      categorias,
      // sem o preco de custo, que so o admin ve
      produtos: produtos.map(({ id, nome, codigo_barras, preco, estoque, imagem, categoria_id }) => ({ id, nome, codigo_barras, preco, estoque, imagem, categoria_id })),
    })
  } catch {
    // fica com o que ja tinha
  } finally {
    aAtualizar = false
  }
}

export function lojaGuardada() {
  const loja = ler<LojaGuardada>(LOJA)
  if (!loja || Date.now() - loja.desde > VELHA) throw new ErroLocal(t('Sem internet, e este aparelho ainda não tem os produtos guardados.'))
  return loja
}

export function pesquisarGuardados({ nome, categoria_id, pagina, limite = 24 }: FiltrosProduto): PaginaProdutos {
  const termo = semAcentos(nome.trim())
  const lista = lojaGuardada().produtos
    .filter((p) => !termo || semAcentos(p.nome).includes(termo) || p.codigo_barras?.includes(nome.trim()))
    .filter((p) => !categoria_id || (categoria_id === 'nenhuma' ? p.categoria_id === null : String(p.categoria_id) === categoria_id))
    .sort((a, b) => a.nome.localeCompare(b.nome))
  return {
    produtos: lista.slice((pagina - 1) * limite, pagina * limite)
      .map((p) => ({ ...p, iva: null, estoque_minimo: 0, fornecedor_id: null, categoria_nome: null, fornecedor_nome: null })),
    total: lista.length,
    pagina,
    totalPaginas: Math.ceil(lista.length / limite),
  }
}

export const guardarConta = (permissoes: string[], caixa: DetalheCaixa | null) => guardar(CONTA, { usuario_id: eu()?.id, permissoes, caixa: caixa && { ...caixa, movimentos: [] } })

export function contaGuardada() {
  const conta = ler<ContaGuardada>(CONTA)
  if (!conta || conta.usuario_id !== eu()?.id) throw new ErroLocal(t('Sem ligação ao servidor.'))
  return conta
}

// --- carrinho ---

const centimos = (valor: number | string) => Math.round(Number(valor) * 100)

// as promocoes sao contas do servidor, sem internet nao contam
export function semPromocoes({ itens }: Pick<Carrinho, 'itens'>): Carrinho {
  const novos = itens.map((i) => ({ ...i, subtotal: (centimos(i.preco_unitario) * i.quantidade) / 100, desconto: 0, promocao: null }))
  const total = novos.reduce((acc, i) => acc + centimos(i.subtotal), 0) / 100
  return { itens: novos, subtotal: total, desconto: 0, promocao: null, total }
}

export function porNoCarrinho(carrinho: Carrinho, procurar: (p: ProdutoGuardado) => boolean, naoHa: string) {
  const produto = lojaGuardada().produtos.find(procurar)
  if (!produto) throw new ErroLocal(traduzirServidor(naoHa) ?? naoHa)
  const quantidade = (carrinho.itens.find((i) => i.produto_id === produto.id)?.quantidade ?? 0) + 1
  if (quantidade > produto.estoque) {
    const falta = `stock insuficiente, disponível: ${produto.estoque}`
    throw new ErroLocal(traduzirServidor(falta) ?? falta)
  }
  const item: ItemCarrinho = {
    produto_id: produto.id, nome: produto.nome, preco_unitario: Number(produto.preco), quantidade,
    subtotal: 0, estoque: produto.estoque, imagem: produto.imagem, desconto: 0, promocao: null,
  }
  const jaEsta = carrinho.itens.some((i) => i.produto_id === produto.id)
  const itens = jaEsta ? carrinho.itens.map((i) => (i.produto_id === produto.id ? item : i)) : [...carrinho.itens, item]
  return { nome: produto.nome, carrinho: semPromocoes({ itens }) }
}

// o carrinho mexido sem internet fica aqui ate se poder levar para o servidor
export const guardarCarrinho = ({ itens }: Carrinho) => guardar(CARRINHO, { usuario_id: eu()?.id, itens })
export const esquecerCarrinho = () => localStorage.removeItem(CARRINHO)

export function carrinhoGuardado() {
  const guardado = ler<{ usuario_id: number; itens: ItemCarrinho[] }>(CARRINHO)
  return guardado && guardado.usuario_id === eu()?.id ? semPromocoes(guardado) : null
}

// --- vendas por enviar ---

const ouvintes = new Set<() => void>()
const lerVendas = () => ler<VendaPorEnviar[]>(VENDAS) ?? []

function gravarVendas(vendas: VendaPorEnviar[]) {
  const certo = guardar(VENDAS, vendas)
  ouvintes.forEach((ouvinte) => ouvinte())
  return certo
}

function ouvirVendas(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  window.addEventListener('storage', ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
    window.removeEventListener('storage', ouvinte)
  }
}

export function useVendasPorEnviar() {
  const texto = useSyncExternalStore(ouvirVendas, () => localStorage.getItem(VENDAS), () => null)
  return useMemo(() => (texto ? lerVendas() : []), [texto])
}

// devolve o troco
export function guardarVenda(carrinho: Carrinho, clienteId: number | null, pagamentos: Pagamento[]) {
  const usuario = eu()
  const total = centimos(carrinho.total)
  const troco = pagamentos.reduce((acc, p) => acc + centimos(p.valor_pago), 0) - total
  const dinheiro = pagamentos.filter((p) => p.metodo === 'dinheiro').reduce((acc, p) => acc + centimos(p.valor_pago), 0)
  // as mesmas regras do servidor: o troco sai sempre do dinheiro
  if (troco > dinheiro) throw new ErroLocal(traduzirServidor('o valor pago é superior ao total da venda') ?? '')

  const venda: VendaPorEnviar = {
    usuario_id: usuario?.id ?? 0,
    usuario_nome: usuario?.nome ?? '',
    chave: novaChave(),
    chave_finalizar: tirarPendente('finalizar'),
    feita_em: new Date().toISOString(),
    cliente_id: clienteId,
    itens: carrinho.itens.map(({ produto_id, quantidade, preco_unitario }) => ({ produto_id, quantidade, preco_unitario })),
    pagamentos,
    total: carrinho.total,
  }
  if (!usuario || !gravarVendas([...lerVendas(), venda])) throw new ErroLocal(t('Não foi possível guardar a venda neste aparelho.'))

  const loja = ler<LojaGuardada>(LOJA)
  if (loja) {
    const vendidos = new Map(venda.itens.map((i) => [i.produto_id, i.quantidade]))
    guardar(LOJA, { ...loja, produtos: loja.produtos.map((p) => ({ ...p, estoque: Math.max(0, p.estoque - (vendidos.get(p.id) ?? 0)) })) })
  }
  return troco / 100
}

export const apagarVenda = (chave: string) => gravarVendas(lerVendas().filter((v) => v.chave !== chave))

let aEnviar = false

// envia as vendas da conta aberta; devolve os produtos que faltaram no stock
// as que o servidor recusou ficam na lista com o motivo, e so vao outra vez com "todas"
export async function enviarVendas(todas: boolean) {
  const faltas: { nome: string; faltaram: number }[] = []
  if (aEnviar || !temRede()) return faltas
  aEnviar = true
  let enviadas = 0
  try {
    for (const venda of lerVendas().filter((v) => v.usuario_id === eu()?.id && (todas || !v.erro))) {
      const { chave, chave_finalizar, feita_em, cliente_id, itens, pagamentos } = venda
      try {
        const { data } = await api.post<{ venda: { faltas: typeof faltas } }>('/vendas/sem-rede', { chave, chave_finalizar, feita_em, cliente_id, itens, pagamentos })
        apagarVenda(venda.chave)
        faltas.push(...data.venda.faltas)
        enviadas++
      } catch (erro) {
        const estado = axios.isAxiosError(erro) ? erro.response?.status : undefined
        // sem rede ou sessao terminada: ficam todas para a proxima
        if (!estado || estado === 401 || estado === 429) break
        // problema no servidor: esta fica para a proxima, as outras seguem
        if (estado >= 500) continue
        const mensagem = mensagemErro(erro, 'Não foi possível enviar a venda.')
        gravarVendas(lerVendas().map((v) => (v.chave === venda.chave ? { ...v, erro: mensagem } : v)))
      }
    }
  } finally {
    aEnviar = false
  }
  if (enviadas > 0) atualizarGuardada(false)
  return faltas
}
