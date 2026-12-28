'use client'

import { useEffect, useState } from 'react'
import { Plus, Search } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import PainelLateral from '@/components/ui/PainelLateral'
import { useAuth } from '@/context/AuthContext'
import { haQuanto, primeiroNome, resumoMensagem } from '@/lib/chat'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { pesquisarMensagens } from '@/services/chat'
import type { ConversaChat, ResultadoChat } from '@/types'
import Bola from './Bola'
import NovaConversa from './NovaConversa'

const filtros = ['Todas', 'Não lidas', 'Equipas', 'Pessoal'] as const

interface ListaConversasProps {
  conversas: ConversaChat[]
  escolhida: number | null
  onAbrir: (id: number, mensagem?: number) => void
  onCriada: (id: number) => Promise<void>
  className: string
}

export default function ListaConversas({ conversas, escolhida, onAbrir, onCriada, className }: ListaConversasProps) {
  const { usuario } = useAuth()
  const [filtro, setFiltro] = useState<(typeof filtros)[number]>('Todas')
  const [termo, setTermo] = useState('')
  const [resultados, setResultados] = useState<{ termo: string; mensagens: ResultadoChat[] } | null>(null)
  const [erro, setErro] = useState('')
  const [nova, setNova] = useState(false)

  const procura = termo.trim()
  const porLer = conversas.reduce((soma, c) => soma + c.por_ler, 0)

  useEffect(() => {
    if (procura.length < 2) return
    let ativo = true
    const espera = setTimeout(() => {
      pesquisarMensagens(procura)
        .then((mensagens) => { if (ativo) { setResultados({ termo: procura, mensagens }); setErro('') } })
        .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível pesquisar.')))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [procura])

  const autor = (m: { usuario_id: number; autor: string }) => (m.usuario_id === usuario?.id ? t('Tu') : primeiroNome(m.autor))

  const visiveis = conversas.filter((c) =>
    c.nome.toLowerCase().includes(procura.toLowerCase()) &&
    (filtro === 'Todas' || (filtro === 'Não lidas' ? c.por_ler > 0 || c.id === escolhida : Boolean(c.equipa) === (filtro === 'Equipas'))))
  const grupos = [
    { titulo: t('Equipas'), lista: visiveis.filter((c) => c.equipa) },
    { titulo: t('Pessoal'), lista: visiveis.filter((c) => !c.equipa) },
  ].filter((g) => g.lista.length > 0)
  const mensagens = procura.length >= 2 && resultados?.termo === procura ? resultados.mensagens : null

  return (
    <aside className={`flex-col w-full min-h-0 border-r lg:w-80 shrink-0 bg-cizento max-md:bg-white border-linha ${className}`}>
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-gray-700">{porLer === 0 ? t('Tudo lido') : t('{n} por ler', { n: porLer })}</p>
          <button type="button" onClick={() => setNova(true)} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white rounded-lg bg-dour hover:bg-[#9a7420] transition-colors">
            <Plus size={14} /> {t('Nova conversa')}
          </button>
        </div>
        <div className="relative">
          <Search size={16} className="absolute text-gray-600 -translate-y-1/2 left-3 top-1/2" />
          <input
            type="search"
            aria-label={t('Pesquisar conversas ou mensagens')}
            placeholder={t('Pesquisar conversas...')}
            value={termo}
            onChange={(e) => setTermo(e.target.value)}
            className="w-full py-2.5 pl-9 pr-3 text-sm bg-white border border-transparent max-md:border-linha rounded-lg focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour"
          />
        </div>
        <div className="flex justify-between gap-1">
          {filtros.map((f) => (
            <button key={f} type="button" aria-pressed={f === filtro} onClick={() => setFiltro(f)} className={`px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap rounded-full transition-colors ${f === filtro ? 'bg-verde text-white' : 'text-gray-700 hover:bg-cizento-escuro'}`}>
              {t(f)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 px-2 pb-4 overflow-y-auto">
        <Alerta>{erro}</Alerta>
        {grupos.length === 0 && !mensagens?.length && <p className="px-2 py-4 text-sm text-gray-600">{t('Nenhuma conversa encontrada.')}</p>}
        {grupos.map(({ titulo, lista }) => (
          <section key={titulo}>
            <h2 className="px-2 pt-3 pb-1 text-xs font-semibold text-gray-600">{titulo}</h2>
            <ul className="space-y-1">
              {lista.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onAbrir(c.id)}
                    aria-current={c.id === escolhida}
                    className={`flex items-center w-full gap-3 px-2 py-2.5 text-left rounded-xl border-l-4 transition-colors ${c.id === escolhida ? 'bg-white border-dour' : 'border-transparent hover:bg-cizento-escuro'}`}
                  >
                    <Bola id={c.equipa ? c.id : c.membros[0]?.id ?? 0} nome={c.nome} imagem={c.equipa ? null : c.membros[0]?.imagem} online={c.membros.some((m) => m.online)} />
                    <span className="flex-1 min-w-0">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-gray-900 truncate">{c.nome}</span>
                        {c.ultima && <span className="text-xs text-gray-600 whitespace-nowrap">{haQuanto(c.ultima.criada_em)}</span>}
                      </span>
                      <span className="flex items-center justify-between gap-2 mt-0.5">
                        <span className={`text-xs truncate ${c.por_ler > 0 ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
                          {c.ultima ? `${c.equipa || c.ultima.usuario_id === usuario?.id ? `${autor(c.ultima)}: ` : ''}${resumoMensagem(c.ultima)}` : t('Sem mensagens')}
                        </span>
                        {c.por_ler > 0 && <span aria-label={t('{n} por ler', { n: c.por_ler })} className="flex items-center justify-center h-5 px-1.5 text-xs text-white bg-red-500 rounded-full min-w-5">{c.por_ler}</span>}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
        {mensagens && mensagens.length > 0 && (
          <section>
            <h2 className="px-2 pt-3 pb-1 text-xs font-semibold text-gray-600">{t('Mensagens')}</h2>
            <ul>
              {mensagens.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => onAbrir(m.conversa_id, m.id)} className="w-full px-2 py-2.5 text-left rounded-xl hover:bg-cizento-escuro transition-colors">
                    <span className="flex justify-between gap-2 text-xs text-gray-600">
                      <span className="truncate">{conversas.find((c) => c.id === m.conversa_id)?.nome}</span>
                      <span className="whitespace-nowrap">{haQuanto(m.criada_em)}</span>
                    </span>
                    <span className="block text-sm text-gray-900 truncate">{autor(m)}: {resumoMensagem(m)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <PainelLateral aberto={nova} titulo={t('Nova conversa')} onFechar={() => setNova(false)}>
        <NovaConversa onCriada={async (id) => { await onCriada(id); setNova(false) }} />
      </PainelLateral>
    </aside>
  )
}
