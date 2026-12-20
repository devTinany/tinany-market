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
  const { stock, mensagens, chat } = useNotificacoes()
  const separador = separadores.find((s) => s === parametros.get('ver')) ?? 'Alertas'
  const noChat = separador === 'Mensagens'

  return (
    <div className={noChat ? 'flex flex-col h-full min-h-[30rem] p-4 lg:p-6' : 'p-6'}>
      {/* no telemovel a conversa aberta fica com o ecra todo */}
      <div className={`mb-6 ${noChat && parametros.get('conversa') ? 'hidden lg:block' : ''}`}>
        <CabecalhoPagina titulo={t(separador)} caminho={[t('Notificações'), t(separador)]} voltar="/dashboard" />
        <Separadores
          itens={separadores}
          ativo={separador}
          avisos={{ Alertas: stock, Mensagens: chat, WhatsApp: mensagens }}
          onMudar={(s) => router.replace(`/dashboard/notificacoes?ver=${encodeURIComponent(s)}`, { scroll: false })}
        />
      </div>
      {separador === 'Alertas' && <Alertas />}
      {noChat && <Chat />}
      {separador === 'WhatsApp' && <MensagensWhatsApp />}
      {separador === 'Encomendas' && <Encomendas />}
      {separador === 'Promoções' && <Promocoes />}
    </div>
  )
}
