'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import { useNotificacoes } from '@/context/notificacao'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { listarChats } from '@/services/chat'
import type { ConversaChat } from '@/types'
import ConversaAberta from './ConversaAberta'
import ListaConversas from './ListaConversas'

export default function Chat() {
  const router = useRouter()
  const parametros = useSearchParams()
  const { atualizar: atualizarSino } = useNotificacoes()
  const [conversas, setConversas] = useState<ConversaChat[] | null>(null)
  const [erro, setErro] = useState('')
  const escolhida = Number(parametros.get('conversa')) || null
  const mensagem = Number(parametros.get('mensagem')) || null
  const aberta = conversas?.find((c) => c.id === escolhida)

  const carregar = useCallback(async () => {
    try {
      setConversas(await listarChats())
      setErro('')
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível carregar as conversas.'))
    }
  }, [])

  // procura mensagens novas enquanto a pagina esta a vista
  useEffect(() => {
    const verificar = () => { if (!document.hidden) carregar() }
    const inicio = setTimeout(verificar, 0)
    const intervalo = setInterval(verificar, 4000)
    document.addEventListener('visibilitychange', verificar)
    return () => {
      clearTimeout(inicio)
      clearInterval(intervalo)
      document.removeEventListener('visibilitychange', verificar)
    }
  }, [carregar])

  const aoLer = useCallback(() => Promise.all([carregar(), atualizarSino()]), [carregar, atualizarSino])

  function abrir(id: number | null, irPara?: number) {
    const destino = new URLSearchParams({ ver: 'Mensagens' })
    if (id) destino.set('conversa', String(id))
    if (irPara) destino.set('mensagem', String(irPara))
    router.push(`/dashboard/notificacoes?${destino}`, { scroll: false })
  }

  if (!conversas) return erro ? <Alerta>{erro}</Alerta> : <Carregando />

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-3">
      <Alerta>{erro}</Alerta>
      <div className={`flex flex-1 min-h-0 overflow-hidden border rounded-2xl border-linha ${aberta ? 'max-md:border-0 max-md:rounded-none' : ''}`}>
        <ListaConversas
          conversas={conversas.filter((c) => c.equipa || c.ultima || c.id === escolhida)}
          escolhida={escolhida}
          onAbrir={abrir}
          onCriada={async (id) => { await carregar(); abrir(id) }}
          className={aberta ? 'hidden lg:flex' : 'flex'}
        />
        {aberta ? (
          <ConversaAberta
            key={`${aberta.id}-${aberta.limpa_ate}-${mensagem}`}
            conversa={aberta}
            irPara={mensagem}
            onVoltar={() => abrir(null)}
            onMudou={carregar}
            onLida={aoLer}
          />
        ) : (
          <p className="items-center justify-center flex-1 hidden p-6 text-sm text-gray-600 bg-white lg:flex">{t('Escolhe uma conversa para ler e escrever.')}</p>
        )}
      </div>
    </div>
  )
}
