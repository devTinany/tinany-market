'use client'

import { FiMenu, FiBell } from 'react-icons/fi'
import { useNotifications } from '@/context/notificacao'
import { usePathname, useRouter } from 'next/navigation'
import { estaAtivo, menuItems, otherItems } from './sidebar'
import Pesquisa from '@/components/dashboard/pesquisa'

interface NavbarProps {
  onMenuClick: () => void
}

export default function Navbar({ onMenuClick }: NavbarProps) {
  const { hasLowStock, isRinging, unreadCount } = useNotifications()
  const router = useRouter()
  const pathname = usePathname()
  const pagina = [...menuItems, ...otherItems].find((item) => estaAtivo(item.href, pathname))?.name ?? 'Dashboard'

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
            hasLowStock ? 'text-red-500' : unreadCount > 0 ? 'text-gray-700' : 'text-gray-600'
          }`}
          title="Ver notificações"
        >
          <FiBell size={20} className={isRinging ? 'animate-shake' : ''} />
          {unreadCount > 0 && (
            <span className={`absolute top-1 right-1 w-2 h-2 rounded-full ${
              hasLowStock ? 'bg-red-500' : 'bg-red-500'
            }`}></span>
          )}
        </button>

        <Pesquisa />
      </div>
    </header>
  )
}