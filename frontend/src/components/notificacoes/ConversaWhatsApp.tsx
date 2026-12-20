'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import LigacaoWhatsApp from '@/components/ui/LigacaoWhatsApp'
import { useNotificacoes } from '@/context/notificacao'
import { formatarData } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { marcarLidas, verConversa } from '@/services/notificacoes'
import type { Conversa, Mensagem } from '@/types'

export default function ConversaWhatsApp({ conversa }: { conversa: Conversa }) {
  const { atualizar } = useNotificacoes()
  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null)
  const [erro, setErro] = useState('')
  const { telefone, por_ler } = conversa

  // abrir a conversa conta como lida
  useEffect(() => {
    let ativo = true
    verConversa(telefone)
      .then(async (lista) => {
        if (!ativo) return
        setMensagens(lista)
        setErro('')
        if (por_ler > 0 && lista.length > 0) {
          await marcarLidas(telefone, Math.max(...lista.map((m) => m.id)))
          await atualizar()
        }
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível abrir a conversa.')))
    return () => { ativo = false }
  }, [telefone, por_ler, atualizar])

  return (
    <Cartao className="space-y-5">
      <div>
        <h2 className="font-bold text-gray-900 break-words">{conversa.cliente?.nome ?? conversa.nome ?? t('Número desconhecido')}</h2>
        <p className="text-sm text-gray-700">+{telefone}</p>
        {conversa.cliente && <Link href={`/dashboard/clientes/${conversa.cliente.id}`} className="text-sm font-semibold text-dourado hover:underline">{t('Ver ficha do cliente')}</Link>}
      </div>
      <Alerta>{erro}</Alerta>
      {!mensagens && !erro && <Carregando />}
      <ul className="space-y-3 overflow-y-auto max-h-96">
        {mensagens?.map((m) => (
          <li key={m.id} className="px-4 py-3 bg-white rounded-2xl rounded-tl-none w-fit max-w-[85%]">
            <p className="text-sm text-gray-900 whitespace-pre-wrap break-words">{m.texto}</p>
            <p className="mt-1 text-xs text-gray-500">{formatarData(m.recebida_em)}</p>
          </li>
        ))}
      </ul>
      <LigacaoWhatsApp telefone={telefone} className="w-full">{t('Responder no WhatsApp')}</LigacaoWhatsApp>
    </Cartao>
  )
}
