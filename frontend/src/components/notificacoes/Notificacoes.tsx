'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import Chat from '@/components/chat/Chat'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Separadores from '@/components/ui/Separadores'
import { useNotificacoes } from '@/context/notificacao'
import { t } from '@/lib/idioma'
import Alertas from './Alertas'
import Encomendas from './Encomendas'
import MensagensWhatsApp from './MensagensWhatsApp'
import Promocoes from './Promocoes'

const separadores = ['Alertas', 'Mensagens', 'WhatsApp', 'Encomendas', 'Promoções'] as const

export default function Notificacoes() {
  const router = useRouter()
  const parametros = useSearchParams()
  const { stock, validades, mensagens, chat } = useNotificacoes()
  const separador = separadores.find((s) => s === parametros.get('ver')) ?? 'Alertas'
  const noChat = separador === 'Mensagens'
  const aConversar = noChat && Boolean(parametros.get('conversa'))

  return (
    <div className={noChat ? `flex flex-col h-full min-h-[30rem] lg:p-6 ${aConversar ? 'md:p-4' : 'px-4 pb-4 md:p-4'}` : 'px-4 pb-4 md:p-6'}>
      {/* no telemovel a conversa aberta fica com o ecra todo */}
      <div className={aConversar ? 'hidden mb-6 lg:block' : 'mb-6 max-md:contents'}>
        <CabecalhoPagina titulo={t(separador)} caminho={[t('Notificações'), t(separador)]} voltar="/dashboard" />
        <div className="max-md:mb-4">
        <Separadores
          itens={separadores}
          ativo={separador}
          avisos={{ Alertas: stock + validades, Mensagens: chat, WhatsApp: mensagens }}
          onMudar={(s) => router.replace(`/dashboard/notificacoes?ver=${encodeURIComponent(s)}`, { scroll: false })}
        />
        </div>
      </div>
      {separador === 'Alertas' && <Alertas />}
      {noChat && <Chat />}
      {separador === 'WhatsApp' && <MensagensWhatsApp />}
      {separador === 'Encomendas' && <Encomendas />}
      {separador === 'Promoções' && <Promocoes />}
    </div>
  )
}
