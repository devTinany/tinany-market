import api from './api'
import { pedidoUnico } from './pedidoUnico'
import type { Carrinho, DetalheVenda, FiltrosVenda, Metodo, PaginaVendas } from '@/types'

type RespostaCarrinho = { carrinho: Carrinho }

export async function buscarCarrinho() {
  const { data } = await api.get<Carrinho>('/carrinho')
  return data
}

export async function adicionarAoCarrinho(produto_id: number, quantidade = 1) {
  const { data } = await api.post<RespostaCarrinho>('/carrinho/adicionar', { produto_id, quantidade })
  return data.carrinho
}

export async function mudarQuantidade(produto_id: number, quantidade: number) {
  const { data } = await api.put<RespostaCarrinho>('/carrinho/atualizar', { produto_id, quantidade })
  return data.carrinho
}

// devolve tambem o nome, para mostrar o que foi lido
export async function adicionarPorCodigo(codigo_barras: string) {
  const { data } = await api.post<RespostaCarrinho & { nome: string }>('/carrinho/adicionar', { codigo_barras })
  return data
}

export async function limparCarrinho() {
  const { data } = await api.delete<RespostaCarrinho>('/carrinho/limpar')
  return data.carrinho
}

// devolve o id da venda
// os itens so servem para saber se e a mesma venda que falhou
export async function finalizarVenda(cliente_id: number | null, total: number, itens: unknown = null) {
  const corpo = { cliente_id, total }
  const { data } = await pedidoUnico('finalizar', { corpo, itens }, (headers) => api.post<{ venda: { venda_id: number } }>('/vendas/finalizar', corpo, { headers }))
  return data.venda.venda_id
}

export async function listarVendas(filtros: FiltrosVenda) {
  const { data } = await api.get<PaginaVendas>('/vendas', { params: filtros })
  return data
}

export async function buscarVenda(id: number) {
  const { data } = await api.get<DetalheVenda>(`/vendas/${id}`)
  return data
}

// devolve o troco
export async function cobrarVenda(id: number, pagamentos: { metodo: Metodo; valor_pago: number }[]) {
  const { data } = await pedidoUnico(`pagar:${id}`, pagamentos, (headers) => api.post<{ resumo: { troco_total: number } }>(`/vendas/${id}/pagar`, { pagamentos }, { headers }))
  return data.resumo.troco_total
}

export async function cancelarVenda(id: number, motivo: string) {
  await api.post(`/vendas/${id}/cancelar`, { motivo })
}

// devolve quanto se da ao cliente, e quanto disso sai do caixa
export async function devolverProdutos(id: number, itens: { item_id: number; quantidade: number }[], motivo: string, volta_ao_stock: boolean) {
  const corpo = { itens, motivo, volta_ao_stock }
  const { data } = await pedidoUnico(`devolver:${id}`, corpo, (headers) => api.post<{ resultado: { valor: number; dinheiro: number } }>(`/vendas/${id}/devolver`, corpo, { headers }))
  return data.resultado
}

async function buscarRecibo(id: number) {
  const { data } = await api.get<Blob>(`/vendas/${id}/recibo/pdf`, { responseType: 'blob' })
  return URL.createObjectURL(new Blob([data], { type: 'application/pdf' }))
}

let moldura: HTMLIFrameElement | null = null

// abre a janela de impressao sem sair da pagina
export async function imprimirRecibo(id: number) {
  const url = await buscarRecibo(id)
  moldura?.remove()
  moldura = document.createElement('iframe')
  moldura.style.display = 'none'
  moldura.src = url
  await new Promise<void>((pronto, falhou) => {
    if (!moldura) return falhou()
    moldura.onload = () => {
      try {
        moldura?.contentWindow?.print()
        pronto()
      } catch (e) {
        falhou(e)
      }
    }
    document.body.append(moldura)
  })
}

export async function descarregarRecibo(id: number, numero: string) {
  const url = await buscarRecibo(id)
  const ligacao = document.createElement('a')
  ligacao.href = url
  ligacao.download = `recibo-${numero}.pdf`
  ligacao.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
