import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { t } from '@/lib/idioma'

interface CabecalhoPaginaProps {
  titulo: string
  caminho: string[]
  voltar: string
  children?: ReactNode
}

export default function CabecalhoPagina({ titulo, caminho, voltar, children }: CabecalhoPaginaProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
      <div>
        <div className="flex items-center gap-4 mb-2">
          <Link href={voltar} aria-label={t('Voltar')} className="px-3 py-1.5 bg-cizento hover:bg-cizento-escuro rounded-lg transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <p className="text-sm text-gray-600">
            {caminho.map((parte, i) => (
              <span key={parte} className={i === caminho.length - 1 ? 'font-semibold text-gray-900' : ''}>
                {i > 0 && <span className="mx-2">&gt;</span>}
                {parte}
              </span>
            ))}
          </p>
        </div>
        <h1 className="text-2xl font-bold text-gray-900">{titulo}</h1>
      </div>
      {children}
    </header>
  )
}
