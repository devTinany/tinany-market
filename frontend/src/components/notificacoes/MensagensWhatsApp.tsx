'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import { useNotificacoes } from '@/context/notificacao'
import { formatarData } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { listarConversas } from '@/services/notificacoes'
import type { Conversa } from '@/types'
import ConversaWhatsApp from './ConversaWhatsApp'
import EscreverCliente from './EscreverCliente'

export default function MensagensWhatsApp() {
  const { mensagens } = useNotificacoes()
  const [dados, setDados] = useState<{ ligado: boolean; conversas: Conversa[] } | null>(null)
  const [telefone, setTelefone] = useState<string | null>(null)
  const [erro, setErro] = useState('')

  // volta a carregar quando chega ou se le uma mensagem
  useEffect(() => {
    let ativo = true
    listarConversas()
      .then((d) => { if (ativo) { setDados(d); setErro('') } })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as mensagens.')))
    return () => { ativo = false }
  }, [mensagens])

  const escolhida = dados?.conversas.find((c) => c.telefone === telefone)

  return (
    <div className="space-y-6">
      <div className="grid items-start gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <div className={`space-y-4 ${escolhida ? 'hidden lg:block' : ''}`}>
          <Alerta>{erro}</Alerta>
          {!dados && !erro && <Carregando />}
          {dados && !dados.ligado && (
            <p className="px-4 py-3 text-sm rounded-lg bg-amber-100 text-amber-900">
              {t('Escolhe o cliente e acaba a mensagem: o WhatsApp abre com tudo escrito, só falta enviar. As respostas chegam ao teu WhatsApp, não aparecem aqui.')}
            </p>
          )}
          {dados?.ligado && dados.conversas.length === 0 && <p className="text-sm text-gray-600">{t('Ainda não chegaram mensagens.')}</p>}
          {dados?.conversas.map((c) => (
            <Cartao key={c.telefone} selecionado={c.telefone === telefone} onClick={() => setTelefone(c.telefone)} className="w-full">
              <span className="flex items-center justify-between gap-3 mb-1">
                <span className="min-w-0 text-sm font-bold text-gray-900 truncate">{c.cliente?.nome ?? c.nome ?? `+${c.telefone}`}</span>
                <span className="text-xs text-gray-900 whitespace-nowrap">{formatarData(c.recebida_em)}</span>
              </span>
              <span className="flex items-center justify-between gap-3">
                <span className={`min-w-0 text-sm text-gray-900 truncate ${c.por_ler > 0 ? 'font-semibold' : ''}`}>{c.texto}</span>
                {c.por_ler > 0 && <span aria-label={t('{n} por ler', { n: c.por_ler })} className="flex items-center justify-center h-5 px-1.5 text-xs text-white bg-red-500 rounded-full min-w-5">{c.por_ler}</span>}
              </span>
            </Cartao>
          ))}
        </div>

        {escolhida ? (
          <div>
            <Botao variante="secundario" onClick={() => setTelefone(null)} className="mb-4 lg:hidden">{t('Voltar à lista')}</Botao>
            <ConversaWhatsApp key={escolhida.telefone} conversa={escolhida} />
          </div>
        ) : (
          dados && dados.conversas.length > 0 && <p className="hidden text-sm text-gray-600 lg:block">{t('Escolhe uma conversa para ler as mensagens.')}</p>
        )}
      </div>
      <div className={escolhida ? 'hidden lg:block' : ''}><EscreverCliente /></div>
    </div>
  )
}
