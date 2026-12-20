import { Check, CheckCheck } from 'lucide-react'
import { primeiroNome } from '@/lib/chat'
import { formatarHora } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import type { MensagemChat } from '@/types'
import Anexo from './Anexo'
import Bola from './Bola'

interface BolhaProps {
  mensagem: MensagemChat
  minha: boolean
  equipa: boolean
  // todos os outros ja leram
  lida: boolean
  destacada: boolean
}

export default function Bolha({ mensagem: m, minha, equipa, lida, destacada }: BolhaProps) {
  return (
    <li id={`mensagem-${m.id}`} className={`flex items-end gap-2 ${minha ? 'justify-end' : ''}`}>
      {!minha && <Bola id={m.usuario_id} nome={m.autor} imagem={m.imagem} pequena />}
      <div className={`max-w-[80%] lg:max-w-[65%] px-4 py-2.5 rounded-2xl ${minha ? 'bg-verde text-white rounded-br-none' : 'bg-cizento text-gray-900 rounded-bl-none'} ${destacada ? 'ring-2 ring-dour' : ''}`}>
        {!minha && equipa && <p className="mb-0.5 text-xs font-bold text-dourado">{primeiroNome(m.autor)}</p>}
        {m.anexo && <Anexo mensagem={m} />}
        {m.texto && <p className="text-sm whitespace-pre-wrap break-words">{m.texto}</p>}
        <p className="flex items-center justify-end gap-1 mt-1 text-xs opacity-80">
          {formatarHora(m.criada_em)}
          {minha && (lida
            ? <CheckCheck size={15} role="img" aria-label={t('Lida')} className="text-[#e0b85a]" />
            : <Check size={15} role="img" aria-label={t('Enviada')} />)}
        </p>
      </div>
    </li>
  )
}
