'use client'

import { useEffect, useRef, useState } from 'react'
import { Paperclip, SendHorizontal, Smile, X } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { enviarAnexo, enviarMensagem } from '@/services/chat'

// caras e gestos, pelo numero de cada simbolo
const caras = [
  0x1f600, 0x1f602, 0x1f605, 0x1f60a, 0x1f609, 0x1f60d, 0x1f618, 0x1f60e, 0x1f914, 0x1f610, 0x1f634, 0x1f622,
  0x1f62d, 0x1f621, 0x1f631, 0x1f44d, 0x1f44e, 0x1f44f, 0x1f64f, 0x1f4aa, 0x1f44b, 0x1f91d, 0x1f389, 0x1f525,
].map((n) => String.fromCodePoint(n))

const tipos = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const botao = 'p-2.5 rounded-lg text-gray-700 hover:bg-cizento-escuro transition-colors'

export default function Escrever({ conversa, onEnviada }: { conversa: number; onEnviada: () => Promise<void> }) {
  const campo = useRef<HTMLTextAreaElement>(null)
  const escolher = useRef<HTMLInputElement>(null)
  const [texto, setTexto] = useState('')
  const [ficheiro, setFicheiro] = useState<File | null>(null)
  const [verCaras, setVerCaras] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  // a caixa cresce com o texto, ate certo ponto
  useEffect(() => {
    const caixa = campo.current
    if (!caixa) return
    caixa.style.height = 'auto'
    caixa.style.height = `${Math.min(caixa.scrollHeight, 120)}px`
  }, [texto])

  function juntarCara(cara: string) {
    const inicio = campo.current?.selectionStart ?? texto.length
    const fim = campo.current?.selectionEnd ?? inicio
    setTexto(texto.slice(0, inicio) + cara + texto.slice(fim))
    setVerCaras(false)
    campo.current?.focus()
  }

  function anexar(novo?: File) {
    if (escolher.current) escolher.current.value = ''
    if (!novo) return
    if (!tipos.includes(novo.type)) return setErro(t('Só dá para enviar imagens (JPG, PNG ou WEBP) e PDF.'))
    if (novo.size > 5 * 1024 * 1024) return setErro(t('O ficheiro é demasiado grande (máximo 5 MB).'))
    setErro('')
    setFicheiro(novo)
  }

  async function enviar() {
    const escrito = texto.trim()
    if (ocupado || (!escrito && !ficheiro)) return
    setErro('')
    setVerCaras(false)
    setOcupado(true)
    try {
      if (ficheiro) {
        await enviarAnexo(conversa, ficheiro)
        setFicheiro(null)
      }
      if (escrito) {
        await enviarMensagem(conversa, escrito)
        // se entretanto escreveu mais, fica la
        setTexto((atual) => (atual === texto ? '' : atual))
      }
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível enviar.'))
    } finally {
      await onEnviada()
      setOcupado(false)
      campo.current?.focus()
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); enviar() }} className="relative p-3 space-y-2 border-t border-linha max-md:pb-[calc(12px+env(safe-area-inset-bottom))]">
      <Alerta>{erro}</Alerta>
      {ficheiro && (
        <p className="flex items-center max-w-full gap-2 px-3 py-2 text-sm text-gray-900 rounded-lg bg-cizento w-fit">
          <Paperclip size={14} className="shrink-0" />
          <span className="truncate">{ficheiro.name}</span>
          <button type="button" onClick={() => setFicheiro(null)} aria-label={t('Tirar ficheiro')}><X size={16} /></button>
        </p>
      )}
      {verCaras && (
        <div className="absolute grid grid-cols-8 gap-1 p-2 mb-1 bg-white border shadow-lg left-3 bottom-full rounded-xl border-linha">
          {caras.map((c) => <button key={c} type="button" onClick={() => juntarCara(c)} className="w-9 h-9 text-xl rounded-lg hover:bg-cizento">{c}</button>)}
        </div>
      )}
      <div className="flex items-end gap-1 p-1.5 rounded-2xl bg-cizento">
        <button type="button" onClick={() => setVerCaras(!verCaras)} aria-label={t('Caras')} aria-expanded={verCaras} className={botao}><Smile size={20} /></button>
        <button type="button" onClick={() => escolher.current?.click()} aria-label={t('Anexar ficheiro')} className={botao}><Paperclip size={20} /></button>
        <input ref={escolher} type="file" accept={tipos.join()} onChange={(e) => anexar(e.target.files?.[0])} className="hidden" />
        <textarea
          ref={campo}
          rows={1}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
            e.preventDefault()
            enviar()
          }}
          maxLength={2000}
          aria-label={t('Mensagem')}
          placeholder={t('Escreve uma mensagem...')}
          className="flex-1 min-w-0 px-2 py-2.5 text-sm text-gray-900 bg-transparent resize-none placeholder:whitespace-nowrap focus:outline-none"
        />
        <button type="submit" disabled={ocupado || (!texto.trim() && !ficheiro)} aria-label={t('Enviar')} className="p-2.5 text-white rounded-xl bg-dour hover:bg-[#9a7420] disabled:opacity-50 transition-colors">
          <SendHorizontal size={20} />
        </button>
      </div>
    </form>
  )
}
