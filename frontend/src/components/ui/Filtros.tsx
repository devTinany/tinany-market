'use client'

import { useState, type ReactNode } from 'react'
import { SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { t } from '@/lib/idioma'
import { useTelemovel } from '@/lib/telemovel'
import Botao from './Botao'
import Modal from './Modal'

interface FiltrosProps {
  titulo: string
  // com texto o botao ocupa a linha toda
  texto?: string
  icone?: LucideIcon
  ativos?: boolean
  children: ReactNode
}

// no computador os filtros ficam a vista, no telemovel abrem numa folha
export default function Filtros({ titulo, texto, icone: Icone = SlidersHorizontal, ativos = false, children }: FiltrosProps) {
  const telemovel = useTelemovel()
  const [aberto, setAberto] = useState(false)
  if (!telemovel) return children

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label={texto ? undefined : titulo}
        className={`relative flex items-center justify-center gap-2 h-12 rounded-xl shrink-0 text-gray-900 ${texto ? 'w-full font-semibold bg-cizento' : 'w-12 bg-white border border-linha'}`}
      >
        <Icone size={20} /> {texto}
        {ativos && <span className="absolute w-2.5 h-2.5 rounded-full top-2 right-2 bg-dour" />}
      </button>
      <Modal aberto={aberto} titulo={titulo} onFechar={() => setAberto(false)}>
        <div className="space-y-4">
          {children}
          <Botao onClick={() => setAberto(false)} className="w-full">{t('Ver resultados')}</Botao>
        </div>
      </Modal>
    </>
  )
}
