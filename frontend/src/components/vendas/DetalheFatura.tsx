'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import Modal from '@/components/ui/Modal'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { useTelemovel } from '@/lib/telemovel'
import { mensagemErro } from '@/services/api'
import { buscarLoja } from '@/services/loja'
import { buscarVenda, cobrarVenda, descarregarRecibo, imprimirRecibo } from '@/services/vendas'
import type { DetalheVenda } from '@/types'
import AcoesFatura from './AcoesFatura'
import Estado from './Estado'
import FormCancelar from './FormCancelar'
import FormCobrar from './FormCobrar'
import FormDevolver from './FormDevolver'
import ResumoFatura from './ResumoFatura'
import VendaPaga from './VendaPaga'

interface DetalheFaturaProps {
  id: number
  onMudou: () => void
}

export default function DetalheFatura({ id, onMudou }: DetalheFaturaProps) {
  const telemovel = useTelemovel()
  // no telemovel, quem acaba a venda passa logo a cobranca
  const cobrarLogo = useSearchParams().has('cobrar')
  const [venda, setVenda] = useState<DetalheVenda | null>(null)
  const [versao, setVersao] = useState(0)
  const [erro, setErro] = useState('')
  const [janela, setJanela] = useState<'cobrar' | 'cancelar' | 'devolver' | 'paga' | null>(cobrarLogo ? 'cobrar' : null)
  const [troco, setTroco] = useState<number | null>(null)
  const [devolvido, setDevolvido] = useState<{ valor: number; dinheiro: number } | null>(null)

  useEffect(() => {
    let ativo = true
    buscarVenda(id)
      .then((v) => { if (ativo) { setVenda(v); setErro('') } })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar a venda.')))
    return () => { ativo = false }
  }, [id, versao])

  function atualizar() {
    setJanela(null)
    setVersao((v) => v + 1)
    onMudou()
  }

  async function recibo() {
    if (!venda) return
    try {
      await descarregarRecibo(venda.id, venda.numero_venda)
      setErro('')
    } catch {
      setErro(t('Não foi possível descarregar o recibo.'))
    }
  }

  async function imprimir() {
    try {
      await imprimirRecibo(id)
      setErro('')
    } catch {
      setErro(t('Não foi possível imprimir o recibo. Descarrega-o e imprime a partir do ficheiro.'))
    }
  }

  async function cobrada(valor: number) {
    setTroco(valor)
    atualizar()
    if (telemovel) setJanela('paga')
    const loja = await buscarLoja().catch(() => null)
    if (loja?.imprimir_sozinho) await imprimir()
  }

  if (!venda) return erro ? <Alerta>{erro}</Alerta> : <Carregando />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-gray-900">{venda.numero_venda}</h2>
        <Estado estado={venda.status} />
      </div>

      {troco !== null && venda.status === 'paga' && (
        <p role="status" className="px-4 py-3 text-sm text-green-800 bg-green-100 rounded-lg">
          {t('Pagamento registado.')} {troco > 0 && <>{t('Troco a dar:')} <strong>{formatarKz(troco)}</strong></>}
        </p>
      )}

      {devolvido && (
        <p role="status" className="px-4 py-3 text-sm text-green-800 bg-green-100 rounded-lg">
          {t('Devolução registada. Dá ao cliente:')} <strong>{formatarKz(devolvido.valor)}</strong>
          {devolvido.valor > devolvido.dinheiro && ` (${t('{valor} pelo meio com que pagou', { valor: formatarKz(devolvido.valor - devolvido.dinheiro) })})`}
        </p>
      )}

      <ResumoFatura venda={venda} />

      <Alerta>{erro}</Alerta>
      <AcoesFatura venda={venda} onAbrir={setJanela} onImprimir={imprimir} onDescarregar={recibo} />

      <Modal aberto={janela === 'cobrar' && venda.status === 'pendente'} titulo={t('Cobrar')} onFechar={() => setJanela((j) => (j === 'cobrar' ? null : j))}>
        <FormCobrar total={venda.total} cobrar={(p) => cobrarVenda(venda.id, p)} onCobrada={cobrada} />
      </Modal>
      <Modal aberto={janela === 'paga'} titulo={t('Venda paga')} onFechar={() => setJanela(null)}>
        <VendaPaga numero={venda.numero_venda} total={venda.total} troco={troco ?? 0} erro={erro} onImprimir={imprimir} onDescarregar={recibo} />
      </Modal>
      <Modal aberto={janela === 'devolver'} titulo={t('Devolver produtos')} onFechar={() => setJanela(null)}>
        <FormDevolver venda={venda} onDevolvido={(resultado) => { setDevolvido(resultado); setTroco(null); atualizar() }} />
      </Modal>
      <Modal aberto={janela === 'cancelar'} titulo={t('Cancelar venda')} onFechar={() => setJanela(null)}>
        <FormCancelar venda={venda} onCancelada={atualizar} />
      </Modal>
    </div>
  )
}
