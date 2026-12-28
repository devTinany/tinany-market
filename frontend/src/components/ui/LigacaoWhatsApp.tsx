import { useState, type MouseEvent, type ReactNode } from 'react'
import { MessageCircle } from 'lucide-react'
import { t } from '@/lib/idioma'
import { abrirWhatsApp, linkWhatsApp } from '@/lib/whatsapp'

interface LigacaoWhatsAppProps {
  telefone: string | null
  texto?: string
  className?: string
  children: ReactNode
}

// abre a conversa; sem numero valido nao aparece
export default function LigacaoWhatsApp({ telefone, texto, className = '', children }: LigacaoWhatsAppProps) {
  const [web, setWeb] = useState<string | null>(null)
  const link = linkWhatsApp(telefone, texto)
  if (!link || !telefone) return null

  function abrir(e: MouseEvent) {
    e.preventDefault()
    setWeb(abrirWhatsApp(telefone ?? '', texto))
  }

  return (
    <div className={className}>
      <a href={link} onClick={abrir} className="flex items-center justify-center gap-2 px-5 py-3 max-md:px-3 max-md:min-h-12 text-sm font-semibold text-white rounded-lg bg-verde hover:bg-[#15302e] transition-colors">
        <MessageCircle size={16} /> {children}
      </a>
      {web && <WhatsAppWeb link={web} />}
    </div>
  )
}

export function WhatsAppWeb({ link }: { link: string }) {
  return (
    <a href={link} target="_blank" rel="noopener noreferrer" className="block mt-2 text-xs text-center text-gray-700 underline">
      {t('Não abriu? Usa o WhatsApp Web')}
    </a>
  )
}
