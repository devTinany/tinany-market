'use client'

import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Cartao from '@/components/ui/Cartao'
import Interruptor from '@/components/ui/Interruptor'
import { WhatsAppWeb } from '@/components/ui/LigacaoWhatsApp'
import { t } from '@/lib/idioma'
import { abrirWhatsApp, guardarAplicacao, linkWhatsApp, noTelemovel, saudacao, usaAplicacao } from '@/lib/whatsapp'
import { mensagemErro } from '@/services/api'
import { guardarCliente, pesquisarClientes } from '@/services/clientes'
import type { Cliente } from '@/types'

interface FormMensagemProps {
  cliente: Cliente | null
  // o que estava na pesquisa, para adiantar a ficha do cliente novo
  termo: string
  podeEditar: boolean
  onEscolher: (cliente: Cliente) => void
  onGuardado: () => void
}

export default function FormMensagem({ cliente, termo, podeEditar, onEscolher, onGuardado }: FormMensagemProps) {
  const numero = /^[\d\s+()-]+$/.test(termo)
  // depois de enviar, o cliente novo passa a ter ficha
  const [ficha, setFicha] = useState(cliente)
  const [form, setForm] = useState({
    nome: cliente?.nome ?? (numero ? '' : termo),
    telefone: cliente?.telefone ?? (numero ? termo : ''),
    nif: cliente?.nif ?? '',
    email: cliente?.email ?? '',
    endereco: cliente?.endereco ?? '',
  })
  const [mensagem, setMensagem] = useState(() => saudacao(form.nome))
  const [repetido, setRepetido] = useState<Cliente | null>(null)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')
  const [web, setWeb] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [aplicacao, setAplicacao] = useState(usaAplicacao)

  const campo = (nome: keyof typeof form) => ({
    value: form[nome],
    readOnly: !podeEditar,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const valor = e.target.value
      setForm({ ...form, [nome]: valor })
      setRepetido(null)
      // o cumprimento acompanha o nome, o resto fica como esta
      const antes = saudacao(form.nome)
      if (nome === 'nome' && mensagem.startsWith(antes)) setMensagem(saudacao(valor) + mensagem.slice(antes.length))
    },
  })

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setAviso('')
    setWeb(null)
    const link = linkWhatsApp(form.telefone)
    if (!link) return setErro(t('Escreve um número de telefone completo.'))

    setOcupado(true)
    try {
      if (!ficha) {
        const { clientes } = await pesquisarClientes(form.telefone.trim(), 1, 20)
        const igual = clientes.find((c) => linkWhatsApp(c.telefone) === link)
        if (igual) return setRepetido(igual)
      }
      const mudou = !ficha || (Object.keys(form) as (keyof typeof form)[]).some((c) => form[c].trim() !== (ficha[c] ?? ''))
      if (mudou) {
        setFicha(await guardarCliente(form, ficha?.id))
        setAviso(ficha ? t('Dados do cliente guardados.') : t('Cliente adicionado.'))
        onGuardado()
      }
      setWeb(abrirWhatsApp(form.telefone, mensagem.trim()))
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível guardar o cliente.'))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <Cartao>
      <form onSubmit={enviar} className="space-y-4 [&_input]:bg-white">
        <h2 className="font-bold text-gray-900">{ficha ? ficha.nome : t('Novo cliente')}</h2>
        <Campo rotulo={t('Nome')} {...campo('nome')} maxLength={150} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo={t('Telefone')} type="tel" {...campo('telefone')} maxLength={20} required />
          <Campo rotulo={t('NIF')} {...campo('nif')} maxLength={20} />
          <Campo rotulo={t('Email')} type="email" {...campo('email')} maxLength={100} />
          <Campo rotulo={t('Morada')} {...campo('endereco')} maxLength={255} />
        </div>
        <div>
          <label htmlFor="mensagem-cliente" className="block mb-1 text-xs font-medium text-gray-600">{t('Mensagem')}</label>
          <textarea
            id="mensagem-cliente"
            rows={4}
            maxLength={1000}
            autoFocus={Boolean(cliente)}
            onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            className="w-full px-4 py-3 text-sm text-gray-900 bg-white rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-dour"
          />
        </div>
        <Alerta>{erro}</Alerta>
        {repetido && (
          <div className="px-4 py-3 space-y-2 text-sm rounded-lg bg-amber-100 text-amber-900">
            <p>{t('Este número já é de {nome}.', { nome: repetido.nome })}</p>
            <button type="button" onClick={() => onEscolher(repetido)} className="font-semibold underline">{t('Escrever a {nome}', { nome: repetido.nome })}</button>
          </div>
        )}
        {aviso && <p role="status" className="px-4 py-3 text-sm text-green-800 bg-green-100 rounded-lg">{aviso}</p>}
        <Botao type="submit" disabled={ocupado} className="flex items-center justify-center w-full gap-2">
          <MessageCircle size={16} /> {ficha ? t('Abrir no WhatsApp') : t('Adicionar e abrir no WhatsApp')}
        </Botao>
        {web && <WhatsAppWeb link={web} />}
        {!noTelemovel() && (
          <div className="flex items-center justify-between gap-4 pt-4 border-t border-gray-300">
            <div>
              <p className="text-sm text-gray-900">{t('Abrir na aplicação do WhatsApp')}</p>
              <p className="text-xs text-gray-600">{t('Desliga se este computador não a tiver: abre no WhatsApp Web.')}</p>
            </div>
            <span className="shrink-0">
              <Interruptor ligado={aplicacao} onMudar={(v) => { guardarAplicacao(v); setAplicacao(v) }} rotulo={t('Abrir na aplicação do WhatsApp')} />
            </span>
          </div>
        )}
      </form>
    </Cartao>
  )
}
