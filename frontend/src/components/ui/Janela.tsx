'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { t } from '@/lib/idioma'

interface JanelaProps {
  aberta: boolean
  titulo: string
  onFechar: () => void
  children: ReactNode
  className: string
}

// base do Modal e do PainelLateral
export default function Janela({ aberta, titulo, onFechar, children, className }: JanelaProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const janela = ref.current
    if (aberta && !janela?.open) janela?.showModal()
    if (!aberta && janela?.open) janela.close()
  }, [aberta])

  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      // o react faz chegar aqui o fecho das janelas abertas por cima desta
      onClose={(e) => e.target === e.currentTarget && onFechar()}
      onClick={(e) => e.target === e.currentTarget && onFechar()}
      className={`folha p-0 backdrop:bg-black/50 ${className}`}
    >
      <div className="p-6 h-full overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-gray-900">{titulo}</h2>
          <button type="button" onClick={onFechar} aria-label={t('Fechar')} className="p-2 rounded-lg hover:bg-black/5">
            <X size={18} />
          </button>
        </div>
        {aberta && children}
      </div>
    </dialog>
  )
}
