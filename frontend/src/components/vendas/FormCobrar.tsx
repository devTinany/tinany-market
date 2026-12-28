'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Banknote, CreditCard, Landmark, Plus, Smartphone, Trash2 } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Selecao from '@/components/ui/Selecao'
import { useVendas } from '@/context/vendas'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { useTelemovel } from '@/lib/telemovel'
import { nomeMetodo } from '@/lib/vendas'
import { mensagemErro } from '@/services/api'
import { buscarLoja } from '@/services/loja'
import { cobrarVenda } from '@/services/vendas'
import type { DetalheVenda, Metodo } from '@/types'

const centimos = (valor: string | number) => Math.round(Number(valor) * 100)

const icones = { dinheiro: Banknote, cartao: CreditCard, multicaixa: Smartphone, transferencia: Landmark }

// as notas com que o cliente costuma pagar este total
function notas(total: number) {
  const valores = [500, 1000, 2000, 5000, 10000].map((nota) => Math.ceil(total / nota) * nota)
  return [...new Set(valores)].filter((v) => v > total).slice(0, 3)
}

interface FormCobrarProps {
  venda: DetalheVenda
  onCobrada: (troco: number) => void
}

export default function FormCobrar({ venda, onCobrada }: FormCobrarProps) {
  const { caixa, atualizarCaixa } = useVendas()
  const telemovel = useTelemovel()
  const [linhas, setLinhas] = useState<{ metodo: Metodo; valor: string }[]>([{ metodo: 'dinheiro', valor: venda.total }])
  const [metodos, setMetodos] = useState<Metodo[] | null>(null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  // so os metodos ligados nas configuracoes
  useEffect(() => {
    let ativo = true
    buscarLoja()
      .then((loja) => {
        if (!ativo) return
        setMetodos(loja.metodos)
        setLinhas([{ metodo: loja.metodos[0], valor: venda.total }])
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar os métodos de pagamento.')))
    return () => { ativo = false }
  }, [venda.total])

  if (caixa === null) {
    return (
      <div className="space-y-5">
        <p className="text-sm text-gray-700">{t('O teu caixa está fechado. Abre o caixa para poderes cobrar esta venda.')}</p>
        <Link href="/dashboard/vendas/caixa" className="block px-5 py-3 text-sm font-semibold text-center text-white rounded-lg bg-dour hover:bg-[#9a7420]">{t('Abrir caixa')}</Link>
      </div>
    )
  }

  if (!metodos) return erro ? <Alerta>{erro}</Alerta> : <Carregando />

  const opcoes = metodos.map((m) => ({ valor: m, texto: nomeMetodo(m) }))
  const comBotoes = telemovel && linhas.length === 1
  const proximo = metodos.find((m) => !linhas.some((l) => l.metodo === m))
  const falta = centimos(venda.total) - linhas.reduce((acc, l) => acc + centimos(l.valor), 0)

  function mudar(indice: number, dados: Partial<{ metodo: Metodo; valor: string }>) {
    setLinhas(linhas.map((l, i) => (i === indice ? { ...l, ...dados } : l)))
  }

  async function cobrar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    try {
      const troco = await cobrarVenda(venda.id, linhas.map((l) => ({ metodo: l.metodo, valor_pago: Number(l.valor) })))
      await atualizarCaixa().catch(() => {})
      onCobrada(troco)
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível registar o pagamento.'))
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={cobrar} className="space-y-5">
      <p className="flex justify-between text-lg font-bold text-gray-900"><span>{t('Total')}</span><span>{formatarKz(venda.total)}</span></p>
      {comBotoes && (
        <div role="group" aria-label={t('Método')} className="grid grid-cols-2 gap-2">
          {metodos.map((m) => {
            const Icone = icones[m]
            const escolhido = m === linhas[0].metodo
            return (
              <button key={m} type="button" aria-pressed={escolhido} onClick={() => mudar(0, { metodo: m })} className={`flex items-center gap-2 p-3 text-sm font-semibold text-left text-gray-900 border-[1.5px] rounded-xl min-h-[52px] ${escolhido ? 'border-dour bg-dour/15' : 'border-linha bg-white'}`}>
                <Icone size={20} className="shrink-0" aria-hidden /> <span className="min-w-0 break-words">{nomeMetodo(m)}</span>
              </button>
            )
          })}
        </div>
      )}
      {linhas.map((linha, i) => (
        <div key={i} className="flex items-end gap-3 max-md:gap-2 *:min-w-0">
          <div className={`flex-1 ${comBotoes ? 'hidden' : ''}`}><Selecao rotulo={t('Método')} value={linha.metodo} onChange={(e) => mudar(i, { metodo: e.target.value as Metodo })} opcoes={opcoes} /></div>
          <div className="flex-1"><Campo rotulo={t('Valor recebido (Kz)')} type="number" min="0.01" step="0.01" value={linha.valor} onChange={(e) => mudar(i, { valor: e.target.value })} required /></div>
          {linhas.length > 1 && (
            <button type="button" onClick={() => setLinhas(linhas.filter((_, j) => j !== i))} aria-label={t('Tirar este método')} className="p-3 text-red-600 rounded-lg hover:bg-red-50"><Trash2 size={16} /></button>
          )}
        </div>
      ))}
      {comBotoes && linhas[0].metodo === 'dinheiro' && (
        <div className="fila">
          <button type="button" onClick={() => mudar(0, { valor: venda.total })} className="ficha">{t('Certo')}</button>
          {notas(Number(venda.total)).map((nota) => <button key={nota} type="button" onClick={() => mudar(0, { valor: String(nota) })} className="ficha">Kz {nota.toLocaleString('pt-PT', { useGrouping: 'always' })}</button>)}
        </div>
      )}
      {proximo && (
        <button type="button" onClick={() => setLinhas([...linhas, { metodo: proximo, valor: falta > 0 ? (falta / 100).toFixed(2) : '' }])} className="flex items-center gap-2 text-sm font-semibold text-dourado hover:underline">
          <Plus size={16} /> {t('Dividir por outro método')}
        </button>
      )}
      <p className="flex justify-between text-sm text-gray-700" aria-live="polite">
        <span>{falta > 0 ? t('Falta') : t('Troco')}</span>
        <strong className={falta > 0 ? 'text-red-600' : 'text-gray-900'}>{formatarKz(Math.abs(falta) / 100)}</strong>
      </p>
      <Alerta>{erro}</Alerta>
      <Botao type="submit" disabled={ocupado || falta > 0} className="w-full">{t('Confirmar pagamento')}</Botao>
    </form>
  )
}
