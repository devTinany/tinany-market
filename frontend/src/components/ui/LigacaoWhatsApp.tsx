import type { MouseEvent, ReactNode } from 'react'
import { MessageCircle } from 'lucide-react'
import { linkAplicacao, linkWhatsApp, usaAplicacao } from '@/lib/whatsapp'

interface LigacaoWhatsAppProps {
  telefone: string | null
  texto?: string
  className?: string
  children: ReactNode
}

// abre a conversa; sem numero valido nao aparece
export default function LigacaoWhatsApp({ telefone, texto, className = '', children }: LigacaoWhatsAppProps) {
  const link = linkWhatsApp(telefone, texto)
  if (!link) return null

  function abrir(e: MouseEvent) {
    if (!link || !usaAplicacao()) return
    e.preventDefault()
    window.location.href = linkAplicacao(link)
  }

  return (
    <a href={link} onClick={abrir} target="_blank" rel="noopener noreferrer" className={`inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white rounded-lg bg-verde hover:bg-[#15302e] transition-colors ${className}`}>
      <MessageCircle size={16} /> {children}
    </a>
  )
}
