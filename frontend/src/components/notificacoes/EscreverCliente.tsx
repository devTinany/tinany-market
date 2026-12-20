'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Campo from '@/components/ui/Campo'
import Cartao from '@/components/ui/Cartao'
import Interruptor from '@/components/ui/Interruptor'
import LigacaoWhatsApp from '@/components/ui/LigacaoWhatsApp'
import { t } from '@/lib/idioma'
import { comNome, guardarAplicacao, linkWhatsApp, noTelemovel, usaAplicacao } from '@/lib/whatsapp'
import { mensagemErro } from '@/services/api'
import { pesquisarClientes } from '@/services/clientes'
import type { Cliente } from '@/types'

const modelos = [
  ['Promoção', 'Olá {nome}, temos promoções novas na loja. Passe por cá!'],
  ['Produto chegou', 'Olá {nome}, o produto que procurava já chegou à loja.'],
  ['Agradecer', 'Olá {nome}, obrigado pela sua compra. Volte sempre!'],
]

export default function EscreverCliente() {
  const [aplicacao, setAplicacao] = useState(usaAplicacao)
  const [mensagem, setMensagem] = useState('')
  const [termo, setTermo] = useState('')
  const [clientes, setClientes] = useState<Cliente[] | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    const espera = setTimeout(() => {
      pesquisarClientes(termo.trim(), 1, 5)
        .then((d) => { if (ativo) { setClientes(d.clientes); setErro('') } })
        .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível procurar clientes.')))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [termo])

  // da para escrever a quem ainda nao esta nos clientes
  const soNumero = /^[\d\s+()-]+$/.test(termo.trim()) && linkWhatsApp(termo) !== null

  return (
    <Cartao>
      <h2 className="mb-4 font-bold text-gray-900">{t('Escrever a um cliente')}</h2>
      <label htmlFor="mensagem-cliente" className="block mb-1 text-sm text-gray-600">{t('Mensagem (opcional)')}</label>
      <textarea
        id="mensagem-cliente"
        rows={3}
        maxLength={1000}
        value={mensagem}
        onChange={(e) => setMensagem(e.target.value)}
        className="w-full px-4 py-3 text-sm text-gray-900 bg-white rounded-lg resize-y focus:outline-none focus:ring-2 focus:ring-dour"
      />
      <div className="flex flex-wrap gap-2 mt-2">
        {modelos.map(([nome, texto]) => (
          <button key={nome} type="button" onClick={() => setMensagem(t(texto))} className="px-3 py-1.5 text-xs font-semibold text-gray-900 bg-white rounded-full hover:bg-gray-100">{t(nome)}</button>
        ))}
      </div>
      {mensagem.includes('{nome}') && <p className="mt-2 text-xs text-gray-600">{t('No lugar de {nome} vai o nome de cada cliente.')}</p>}
      <div className="mt-4 [&_input]:bg-white">
        <Campo rotulo={t('Pesquisar')} type="search" placeholder={t('Nome, telefone ou NIF')} value={termo} onChange={(e) => setTermo(e.target.value)} />
      </div>
      <Alerta>{erro}</Alerta>
      <ul className="mt-3 divide-y divide-gray-300">
        {clientes?.length === 0 && <li className="py-3 text-sm text-gray-600">{t('Nenhum cliente encontrado.')}</li>}
        {clientes?.length === 0 && soNumero && (
          <li className="flex items-center justify-between gap-3 py-3">
            <p className="text-sm font-semibold text-gray-900">{termo.trim()}</p>
            <LigacaoWhatsApp telefone={termo} texto={comNome(mensagem)}>{t('Abrir')}</LigacaoWhatsApp>
          </li>
        )}
        {clientes?.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{c.nome}</p>
              <p className="text-xs text-gray-600">{c.telefone || t('Sem telefone')}{c.telefone && !linkWhatsApp(c.telefone) && t(' (número incompleto)')}</p>
            </div>
            <LigacaoWhatsApp telefone={c.telefone} texto={comNome(mensagem, c.nome)}>{t('Abrir')}</LigacaoWhatsApp>
          </li>
        ))}
      </ul>
      {!noTelemovel() && (
        <div className="flex items-center justify-between gap-4 pt-4 mt-3 border-t border-gray-300">
          <div>
            <p className="text-sm text-gray-900">{t('Abrir na aplicação do WhatsApp')}</p>
            <p className="text-xs text-gray-600">{t('Desliga se este computador não a tiver: abre no WhatsApp Web.')}</p>
          </div>
          <span className="shrink-0">
            <Interruptor ligado={aplicacao} onMudar={(v) => { guardarAplicacao(v); setAplicacao(v) }} rotulo={t('Abrir na aplicação do WhatsApp')} />
          </span>
        </div>
      )}
    </Cartao>
  )
}
