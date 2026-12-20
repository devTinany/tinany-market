'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Separadores from '@/components/ui/Separadores'
import Alertas from './Alertas'
import Encomendas from './Encomendas'
import Mensagens from './Mensagens'
import Promocoes from './Promocoes'

const separadores = ['Alertas', 'Mensagens', 'Encomendas', 'Promoções'] as const

export default function Notificacoes() {
  const router = useRouter()
  const ver = useSearchParams().get('ver')
  const separador = separadores.find((s) => s === ver) ?? 'Alertas'

  return (
    <div className="p-6">
      <CabecalhoPagina titulo={separador} caminho={['Notificações', separador]} voltar="/dashboard" />
      <div className="space-y-6">
        <Separadores itens={separadores} ativo={separador} onMudar={(s) => router.replace(`/dashboard/notificacoes?ver=${encodeURIComponent(s)}`, { scroll: false })} />
        {separador === 'Alertas' && <Alertas />}
        {separador === 'Mensagens' && <Mensagens />}
        {separador === 'Encomendas' && <Encomendas />}
        {separador === 'Promoções' && <Promocoes />}
      </div>
    </div>
  )
}
