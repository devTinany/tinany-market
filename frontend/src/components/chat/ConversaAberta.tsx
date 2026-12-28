'use client'

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import Confirmar from '@/components/ui/Confirmar'
import PainelLateral from '@/components/ui/PainelLateral'
import { useAuth } from '@/context/AuthContext'
import { nomeDia, primeiroNome } from '@/lib/chat'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { limparConversa, marcarChatLido, verMensagens } from '@/services/chat'
import type { ConversaChat, MensagemChat } from '@/types'
import Bola from './Bola'
import Bolha from './Bolha'
import Escrever from './Escrever'
import FormEquipa from './FormEquipa'

interface ConversaAbertaProps {
  conversa: ConversaChat
  // mensagem escolhida na pesquisa
  irPara: number | null
  onVoltar: () => void
  onMudou: () => Promise<void>
  onLida: () => Promise<unknown>
}

interface Dados {
  mensagens: MensagemChat[]
  ha_mais: boolean
}

// junta as novas as que ja la estavam; se houver um buraco fica so com as novas
function juntar(antes: Dados | null, novas: Dados): Dados {
  const primeira = novas.mensagens[0]?.id
  if (!antes || !primeira) return novas
  const ultima = antes.mensagens.at(-1)?.id ?? 0
  if (novas.ha_mais && primeira > ultima) return novas
  const antigas = antes.mensagens.filter((m) => m.id < primeira)
  return { mensagens: [...antigas, ...novas.mensagens], ha_mais: antigas.length > 0 ? antes.ha_mais : novas.ha_mais }
}

export default function ConversaAberta({ conversa, irPara, onVoltar, onMudou, onLida }: ConversaAbertaProps) {
  const { usuario } = useAuth()
  const caixa = useRef<HTMLDivElement>(null)
  const noFundo = useRef(!irPara)
  const alturaAntes = useRef<number | null>(null)
  const primeiraVez = useRef(true)
  const [dados, setDados] = useState<Dados | null>(null)
  const [erro, setErro] = useState('')
  const [aCarregar, setACarregar] = useState(false)
  const [limpar, setLimpar] = useState(false)
  const [editar, setEditar] = useState(false)
  const { id, por_ler } = conversa
  const ultimaId = conversa.ultima?.id ?? 0

  // sempre que chega uma mensagem nova; ver a conversa conta como lida
  useEffect(() => {
    let ativo = true
    const desde = primeiraVez.current && irPara ? irPara : undefined
    verMensagens(id, { desde })
      .then(async (novas) => {
        if (!ativo) return
        primeiraVez.current = false
        setDados((antes) => juntar(antes, novas))
        setErro('')
        const ultima = novas.mensagens.at(-1)?.id
        if (por_ler > 0 && ultima) {
          await marcarChatLido(id, ultima)
          await onLida()
        }
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível abrir a conversa.')))
    return () => { ativo = false }
  }, [id, ultimaId, por_ler, irPara, onLida])

  const mensagens = dados?.mensagens

  // fica no fundo, a nao ser que a pessoa esteja a ler mais acima
  useLayoutEffect(() => {
    const lista = caixa.current
    if (!lista || !mensagens) return
    if (alturaAntes.current !== null) {
      lista.scrollTop += lista.scrollHeight - alturaAntes.current
      alturaAntes.current = null
    } else if (noFundo.current) {
      lista.scrollTop = lista.scrollHeight
    }
  }, [mensagens])

  const carregada = Boolean(dados)
  useEffect(() => {
    if (carregada && irPara) document.getElementById(`mensagem-${irPara}`)?.scrollIntoView({ block: 'center' })
  }, [carregada, irPara])

  async function verAnteriores() {
    if (!mensagens?.length) return
    setACarregar(true)
    try {
      const antigas = await verMensagens(id, { antes: mensagens[0].id })
      alturaAntes.current = caixa.current?.scrollHeight ?? null
      setDados((atual) => ({ mensagens: [...antigas.mensagens, ...(atual?.mensagens ?? [])], ha_mais: antigas.ha_mais }))
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível carregar as mensagens anteriores.'))
    } finally {
      setACarregar(false)
    }
  }

  const nomes = conversa.membros.slice(0, 3).map((m) => primeiroNome(m.nome)).join(', ')
  const resto = conversa.membros.length - 3
  const outro = conversa.membros[0]
  const subtitulo = conversa.equipa
    ? `${nomes || t('Só tu')}${resto > 0 ? ` ${t('e mais {n}', { n: resto })}` : ''}`
    : !outro ? t('Conta sem acesso') : outro.online ? t('Online') : t('Offline')

  return (
    <section aria-label={conversa.nome} className="flex flex-col flex-1 min-w-0 min-h-0 bg-white">
      <header className="flex items-center gap-3 p-3 border-b border-linha bg-cizento max-md:pt-[calc(12px+env(safe-area-inset-top))]">
        <button type="button" onClick={onVoltar} aria-label={t('Voltar às conversas')} className="p-2 rounded-lg lg:hidden hover:bg-cizento-escuro"><ArrowLeft size={20} /></button>
        <Bola id={conversa.equipa ? id : outro?.id ?? 0} nome={conversa.nome} imagem={conversa.equipa ? null : outro?.imagem} online={conversa.membros.some((m) => m.online)} />
        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-gray-900 truncate">{conversa.nome}</h2>
          <p className="text-xs text-gray-700 truncate">{subtitulo}</p>
        </div>
        {usuario?.tipo === 'admin' && Boolean(conversa.equipa) && !conversa.todos && (
          <button type="button" onClick={() => setEditar(true)} aria-label={t('Editar equipa')} title={t('Editar equipa')} className="p-2 text-gray-700 rounded-lg hover:bg-cizento-escuro"><Pencil size={18} /></button>
        )}
        <button type="button" onClick={() => setLimpar(true)} disabled={!conversa.ultima} aria-label={t('Limpar conversa')} title={t('Limpar conversa')} className="p-2 text-gray-700 rounded-lg hover:bg-cizento-escuro disabled:opacity-40"><Trash2 size={18} /></button>
      </header>

      <div
        ref={caixa}
        onScroll={(e) => { const l = e.currentTarget; noFundo.current = l.scrollHeight - l.scrollTop - l.clientHeight < 80 }}
        className="flex-1 p-4 overflow-y-auto"
      >
        <Alerta>{erro}</Alerta>
        {!dados && !erro && <Carregando />}
        {dados?.ha_mais && (
          <button type="button" onClick={verAnteriores} disabled={aCarregar} className="block mx-auto mb-4 text-sm font-semibold text-dourado hover:underline disabled:opacity-50">
            {aCarregar ? t('A carregar...') : t('Ver mensagens anteriores')}
          </button>
        )}
        {mensagens?.length === 0 && <p className="text-sm text-center text-gray-600">{t('Ainda não há mensagens. Escreve a primeira.')}</p>}
        <ul className="space-y-3">
          {mensagens?.map((m, i) => {
            const dia = nomeDia(m.criada_em)
            return (
              <Fragment key={m.id}>
                {(i === 0 || nomeDia(mensagens[i - 1].criada_em) !== dia) && (
                  <li className="text-center"><span className="inline-block px-3 py-1 text-xs font-semibold text-gray-700 rounded-full bg-cizento">{dia}</span></li>
                )}
                <Bolha mensagem={m} minha={m.usuario_id === usuario?.id} equipa={Boolean(conversa.equipa)} lida={m.id <= conversa.lida_por_todos} destacada={m.id === irPara} />
              </Fragment>
            )
          })}
        </ul>
      </div>

      {conversa.pode_escrever
        ? <Escrever conversa={id} onEnviada={async () => { noFundo.current = true; await onMudou() }} />
        : <p className="p-4 text-sm text-center text-gray-600 border-t border-linha">{t('Esta pessoa já não usa o sistema.')}</p>}

      <Confirmar
        aberto={limpar}
        titulo={t('Limpar conversa')}
        texto={t('As mensagens desaparecem só para ti. As outras pessoas continuam a vê-las.')}
        onConfirmar={async () => { await limparConversa(id); await onLida() }}
        onFechar={() => setLimpar(false)}
      />
      <PainelLateral aberto={editar} titulo={t('Editar equipa')} onFechar={() => setEditar(false)}>
        <FormEquipa equipa={conversa} onGuardada={async () => { await onMudou(); setEditar(false) }} onEliminada={() => { onVoltar(); onMudou() }} />
      </PainelLateral>
    </section>
  )
}
