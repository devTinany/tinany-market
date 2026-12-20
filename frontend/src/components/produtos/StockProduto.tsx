'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Foto from '@/components/ui/Foto'
import Selecao from '@/components/ui/Selecao'
import { formatarData } from '@/lib/formatos'
import { mensagemErro } from '@/services/api'
import { historicoProduto, moverStock } from '@/services/produtos'
import type { MovimentoStock, Produto } from '@/types'

type Tipo = 'entrada' | 'saida' | 'ajuste'

const nomes = { entrada: 'Entrada', saida: 'Saída', ajuste: 'Ajuste', venda: 'Venda' }

interface StockProdutoProps {
  produto: Pick<Produto, 'id' | 'nome' | 'imagem' | 'estoque' | 'estoque_minimo'>
  podeEditar: boolean
  onMudou: () => void
}

export default function StockProduto({ produto, podeEditar, onMudou }: StockProdutoProps) {
  const [estoque, setEstoque] = useState(produto.estoque)
  const [historico, setHistorico] = useState<MovimentoStock[] | null>(null)
  const [versao, setVersao] = useState(0)
  const [tipo, setTipo] = useState<Tipo>('entrada')
  const [quantidade, setQuantidade] = useState('')
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    let ativo = true
    historicoProduto(produto.id)
      .then((dados) => ativo && setHistorico(dados))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar o histórico.')))
    return () => { ativo = false }
  }, [produto.id, versao])

  async function registar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (tipo === 'saida' && Number(quantidade) > estoque) return setErro(`Só há ${estoque} em stock.`)

    setOcupado(true)
    try {
      setEstoque(await moverStock(produto.id, tipo, Number(quantidade), motivo))
      setQuantidade('')
      setMotivo('')
      setVersao((v) => v + 1)
      onMudou()
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível atualizar o stock.'))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Foto imagem={produto.imagem} tamanho={72} />
        <div>
          <p className="font-semibold text-gray-900">{produto.nome}</p>
          <p className="text-sm text-gray-600">Em stock: <strong className="text-gray-900">{estoque}</strong> (mínimo {produto.estoque_minimo})</p>
        </div>
      </div>

      {podeEditar && (
        <form onSubmit={registar} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Selecao
              rotulo="Movimento"
              value={tipo}
              onChange={(e) => setTipo(e.target.value as Tipo)}
              opcoes={[{ valor: 'entrada', texto: 'Entrada' }, { valor: 'saida', texto: 'Saída' }, { valor: 'ajuste', texto: 'Ajuste' }]}
            />
            <Campo
              rotulo={tipo === 'ajuste' ? 'Quantidade contada' : 'Quantidade'}
              type="number"
              min={tipo === 'ajuste' ? 0 : 1}
              step="1"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              required
            />
          </div>
          <Campo rotulo="Motivo (opcional)" value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={255} />
          <Botao type="submit" disabled={ocupado} className="w-full">Registar movimento</Botao>
        </form>
      )}
      <Alerta>{erro}</Alerta>

      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">Histórico</h3>
        {historico?.length === 0 && <p className="text-sm text-gray-500">Ainda não há movimentos.</p>}
        <ul className="divide-y divide-gray-300">
          {historico?.map((m) => (
            <li key={m.id} className="py-3 flex justify-between gap-4 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-gray-900">{nomes[m.tipo]}</p>
                <p className="text-xs text-gray-600 break-words">{m.motivo}</p>
                <p className="text-xs text-gray-500">{formatarData(m.criado_em)}{m.usuario_nome && ` por ${m.usuario_nome}`}</p>
              </div>
              <p className="shrink-0 text-gray-900">{m.estoque_anterior ?? '-'} para <strong>{m.estoque_novo ?? '-'}</strong></p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
