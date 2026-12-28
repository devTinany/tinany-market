'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Foto from '@/components/ui/Foto'
import Selecao from '@/components/ui/Selecao'
import { formatarData } from '@/lib/formatos'
import { t, traduzirServidor } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { historicoProduto, marcarValidade, moverStock, validadesProduto } from '@/services/produtos'
import type { MovimentoStock, Produto, Validade } from '@/types'
import Validades from './Validades'

type Tipo = 'entrada' | 'saida' | 'ajuste' | 'validade'

const nomes = { entrada: 'Entrada', saida: 'Saída', ajuste: 'Ajuste', venda: 'Venda' }

interface StockProdutoProps {
  produto: Pick<Produto, 'id' | 'nome' | 'imagem' | 'estoque' | 'estoque_minimo'>
  podeEditar: boolean
  onMudou: () => void
}

export default function StockProduto({ produto, podeEditar, onMudou }: StockProdutoProps) {
  const [estoque, setEstoque] = useState(produto.estoque)
  const [historico, setHistorico] = useState<MovimentoStock[] | null>(null)
  const [validades, setValidades] = useState<Validade[]>([])
  const [validade, setValidade] = useState('')
  const [versao, setVersao] = useState(0)
  const [tipo, setTipo] = useState<Tipo>('entrada')
  const [quantidade, setQuantidade] = useState('')
  const [motivo, setMotivo] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    let ativo = true
    Promise.all([historicoProduto(produto.id), validadesProduto(produto.id)])
      .then(([movimentos, datas]) => {
        if (!ativo) return
        setHistorico(movimentos)
        setValidades(datas)
        // o movimento mais novo diz quanto ha agora
        if (movimentos[0]?.estoque_novo != null) setEstoque(movimentos[0].estoque_novo)
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar o histórico.')))
    return () => { ativo = false }
  }, [produto.id, versao])

  async function registar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (tipo === 'saida' && Number(quantidade) > estoque) return setErro(t('Só há {n} em stock.', { n: estoque }))

    setOcupado(true)
    try {
      if (tipo === 'validade') await marcarValidade(produto.id, Number(quantidade), validade)
      else setEstoque(await moverStock(produto.id, tipo, Number(quantidade), motivo, tipo === 'entrada' ? validade : undefined))
      setQuantidade('')
      setMotivo('')
      setValidade('')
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
          <p className="text-sm text-gray-600">{t('Em stock: {n} (mínimo {minimo})', { n: estoque, minimo: produto.estoque_minimo })}</p>
        </div>
      </div>

      {podeEditar && (
        <form onSubmit={registar} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Selecao
              rotulo={t('Movimento')}
              value={tipo}
              onChange={(e) => setTipo(e.target.value as Tipo)}
              opcoes={[{ valor: 'entrada', texto: t('Entrada') }, { valor: 'saida', texto: t('Saída') }, { valor: 'ajuste', texto: t('Ajuste') }, { valor: 'validade', texto: t('Marcar validade') }]}
            />
            <Campo
              rotulo={tipo === 'ajuste' ? t('Quantidade contada') : t('Quantidade')}
              type="number"
              min={tipo === 'ajuste' ? 0 : 1}
              step="1"
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
              required
            />
          </div>
          {tipo === 'validade' && <p className="text-sm text-gray-700">{t('Põe a data em unidades que já estão na loja. O stock não muda.')}</p>}
          {(tipo === 'entrada' || tipo === 'validade') && (
            <Campo rotulo={tipo === 'validade' ? t('Validade') : t('Validade (opcional)')} type="date" value={validade} onChange={(e) => setValidade(e.target.value)} max="2099-12-31" required={tipo === 'validade'} />
          )}
          {tipo !== 'validade' && <Campo rotulo={t('Motivo (opcional)')} value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={255} />}
          <Botao type="submit" disabled={ocupado} className="w-full">{tipo === 'validade' ? t('Guardar validade') : t('Registar movimento')}</Botao>
        </form>
      )}
      <Alerta>{erro}</Alerta>

      <Validades validades={validades} podeEditar={podeEditar} onMudou={() => { setVersao((v) => v + 1); onMudou() }} />

      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-2">{t('Histórico')}</h3>
        {historico?.length === 0 && <p className="text-sm text-gray-500">{t('Ainda não há movimentos.')}</p>}
        <ul className="divide-y divide-gray-300">
          {historico?.map((m) => (
            <li key={m.id} className="py-3 flex justify-between gap-4 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-gray-900">{t(nomes[m.tipo])}</p>
                <p className="text-xs text-gray-600 break-words">{m.motivo && (traduzirServidor(m.motivo) ?? m.motivo)}</p>
                <p className="text-xs text-gray-500">{formatarData(m.criado_em)}{m.usuario_nome && ` ${t('por {nome}', { nome: m.usuario_nome })}`}</p>
              </div>
              <p className="shrink-0 text-gray-900">{m.estoque_anterior ?? '-'} {t('para')} <strong>{m.estoque_novo ?? '-'}</strong></p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
