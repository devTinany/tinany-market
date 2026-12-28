'use client'

import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Confirmar from '@/components/ui/Confirmar'
import Modal from '@/components/ui/Modal'
import { useAuth } from '@/context/AuthContext'
import { formatarData, formatarKz } from '@/lib/formatos'
import { contar, t } from '@/lib/idioma'
import { ouvirRede, temRede, useRede, verificarRede } from '@/lib/rede'
import { apagarVenda, enviarVendas, useVendasPorEnviar } from '@/lib/semRede'

// guarda as paginas de venda para abrirem sem internet
async function prepararPaginas() {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return
  await navigator.serviceWorker.register('/sw.js')
  const { active } = await navigator.serviceWorker.ready
  active?.postMessage('guardar')
}

// faixa por cima das paginas: sem internet, ou com vendas ainda por enviar
export default function SemRede() {
  const { usuario } = useAuth()
  const rede = useRede()
  const vendas = useVendasPorEnviar()
  const [aberta, setAberta] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [aApagar, setAApagar] = useState('')
  const [faltas, setFaltas] = useState<string[]>([])
  const id = usuario?.id
  const minhas = vendas.filter((v) => v.usuario_id === id)
  const deOutros = [...new Set(vendas.filter((v) => v.usuario_id !== id).map((v) => v.usuario_nome))]

  useEffect(() => { prepararPaginas().catch(() => {}) }, [])

  useEffect(() => {
    if (!id) return
    const enviar = async (todas: boolean) => {
      const novas = await enviarVendas(todas)
      if (novas.length > 0) setFaltas((f) => [...f, ...novas.map(({ nome, faltaram }) => `${nome} (${faltaram})`)])
    }
    const mudou = () => { if (temRede()) enviar(true) }
    mudou()
    const parar = ouvirRede(mudou)
    const intervalo = setInterval(() => enviar(false), 60 * 1000)
    window.addEventListener('online', verificarRede)
    window.addEventListener('offline', verificarRede)
    return () => {
      parar()
      clearInterval(intervalo)
      window.removeEventListener('online', verificarRede)
      window.removeEventListener('offline', verificarRede)
    }
  }, [id])

  async function tentar() {
    setOcupado(true)
    const novas = await enviarVendas(true)
    setFaltas((f) => [...f, ...novas.map(({ nome, faltaram }) => `${nome} (${faltaram})`)])
    setOcupado(false)
  }

  if (rede && vendas.length === 0 && faltas.length === 0) return null

  return (
    <div role="status" className="px-4 py-2.5 space-y-1 text-sm bg-amber-100 text-amber-900 md:px-6">
      {!rede && <p className="flex items-start gap-2"><WifiOff size={16} className="mt-0.5 shrink-0" aria-hidden /> <span><strong>{t('Sem internet.')}</strong> {t('Podes continuar a vender, mas sem promoções. As vendas são enviadas quando a internet voltar.')}</span></p>}
      {minhas.length > 0 && (
        <p>{contar(minhas.length, '{n} venda por enviar.', '{n} vendas por enviar.')} <button type="button" onClick={() => setAberta(true)} className="font-semibold underline">{t('Ver')}</button></p>
      )}
      {deOutros.length > 0 && <p>{t('Há vendas por enviar de {nomes}. São enviadas quando essa conta entrar neste aparelho.', { nomes: deOutros.join(', ') })}</p>}
      {faltas.length > 0 && (
        <p>{t('Vendeu-se mais do que havia no stock: {produtos}. Conta estes produtos e acerta o stock.', { produtos: faltas.join(', ') })} <button type="button" onClick={() => setFaltas([])} className="font-semibold underline">{t('Está bem')}</button></p>
      )}

      <Modal aberto={aberta && minhas.length > 0} titulo={t('Vendas por enviar')} onFechar={() => setAberta(false)}>
        <div className="space-y-4">
          <ul className="divide-y divide-gray-300">
            {minhas.map((v) => (
              <li key={v.chave} className="py-3 space-y-2 text-sm text-gray-900">
                <div className="flex items-center justify-between gap-3">
                  <span>{formatarData(v.feita_em)}</span>
                  <strong className="whitespace-nowrap">{formatarKz(v.total)}</strong>
                </div>
                {v.erro && <Alerta>{v.erro}</Alerta>}
                {v.erro && <button type="button" onClick={() => setAApagar(v.chave)} className="font-semibold text-red-600 hover:underline">{t('Apagar')}</button>}
              </li>
            ))}
          </ul>
          <Botao onClick={tentar} disabled={!rede || ocupado} className="w-full">{ocupado ? t('A enviar...') : t('Enviar agora')}</Botao>
        </div>
      </Modal>
      <Confirmar
        aberto={aApagar !== ''}
        titulo={t('Apagar venda')}
        texto={t('Esta venda não fica registada em lado nenhum. Apaga só se já a registaste de outra forma.')}
        onConfirmar={async () => { apagarVenda(aApagar) }}
        onFechar={() => setAApagar('')}
      />
    </div>
  )
}
