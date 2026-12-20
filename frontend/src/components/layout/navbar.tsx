'use client'

import { FiMenu, FiBell } from 'react-icons/fi'
import { useNotificacoes } from '@/context/notificacao'
import { usePathname, useRouter } from 'next/navigation'
import { contar, t } from '@/lib/idioma'
import { estaAtivo, menuItems, otherItems } from './sidebar'
import Pesquisa from '@/components/dashboard/pesquisa'

interface NavbarProps {
  onMenuClick: () => void
}

export default function Navbar({ onMenuClick }: NavbarProps) {
  const { stock, mensagens, chat, total, aTocar } = useNotificacoes()
  const router = useRouter()
  const pathname = usePathname()
  const pagina = t([...menuItems, ...otherItems].find((item) => estaAtivo(item.href, pathname))?.name ?? 'Dashboard')
  const novas = mensagens + chat
  const aviso = [
    stock > 0 && contar(stock, '{n} produto com stock baixo', '{n} produtos com stock baixo'),
    novas > 0 && contar(novas, '{n} mensagem nova', '{n} mensagens novas'),
  ].filter(Boolean).join(', ') || t('Sem notificações')

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-6 shadow-sm relative">
      <div className="flex items-center gap-4">
        <button 
          onClick={onMenuClick}
          className="md:hidden p-2 hover:bg-gray-100 rounded-lg text-gray-600"
        >
          <FiMenu size={24} />
        </button>
        <h2 className="text-lg md:text-xl font-semibold text-gray-800">{pagina}</h2>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <button 
          onClick={() => router.push('/dashboard/notificacoes')}
          className={`relative p-2 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer ${
            total > 0 ? 'text-red-500' : 'text-gray-600'
          }`}
          title={aviso}
          aria-label={aviso}
        >
          <FiBell size={20} className={aTocar ? 'animate-shake' : ''} />
          {total > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500"></span>}
        </button>

        <Pesquisa />
      </div>
    </header>
  )
}