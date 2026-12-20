'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  FiHome, FiPackage, FiUsers, FiShoppingCart, FiBarChart2, 
  FiSettings, FiBell, FiHelpCircle, FiX, FiUser, FiLogOut 
} from 'react-icons/fi'
import Avatar from '@/components/ui/Avatar'
import { useAuth } from '@/context/AuthContext'
import { useNotificacoes } from '@/context/notificacao'
import { t } from '@/lib/idioma'

export const menuItems = [
  { name: 'Dashboard', href: '/dashboard', icon: FiHome },
  { name: 'Produtos', href: '/dashboard/produtos', icon: FiPackage },
  { name: 'Vendas (PDV)', href: '/dashboard/vendas', icon: FiShoppingCart },
  { name: 'Clientes', href: '/dashboard/clientes', icon: FiUsers },
  { name: 'Relatórios', href: '/dashboard/relatorios', icon: FiBarChart2 },
  { name: 'Configurações', href: '/dashboard/settings', icon: FiSettings },
]

export const otherItems = [
  { name: 'Notificações', href: '/dashboard/notificacoes', icon: FiBell },
  { name: 'Suporte', href: '/dashboard/suporte', icon: FiHelpCircle },
]

// as subpaginas contam como a pagina do menu
export function estaAtivo(href: string, pathname: string) {
  return pathname === href || (href !== '/dashboard' && pathname.startsWith(`${href}/`))
}

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname()
  const { usuario, logout } = useAuth()
  const { total } = useNotificacoes()

  const getInitials = (nome: string | undefined) => {
    if (!nome) return 'U'
    const partes = nome.split(' ')
    if (partes.length >= 2) {
      return (partes[0][0] + partes[1][0]).toUpperCase()
    }
    return nome.charAt(0).toUpperCase()
  }

  return (
    <>
      {/* fundo escuro no telemovel */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed md:static inset-y-0 left-0 z-50
        w-64 bg-verde text-white 
        transform transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        md:translate-x-0
        flex flex-col
      `}>
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/10">
          <h1 className="text-xl font-bold text-dour tracking-wider">Tinany Market</h1>
          <button 
            onClick={onClose}
            className="md:hidden p-2 hover:bg-white/10 rounded-lg"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* menu principal */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon
            const isActive = estaAtivo(item.href, pathname)

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => onClose()}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-dour text-[#1a1a1a]'
                    : 'text-gray-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon size={20} />
                {t(item.name)}
              </Link>
            )
          })}

          {/* outros */}
          <div className="pt-4 mt-4 border-t border-white/10">
            <p className="px-4 text-xs text-gray-400 uppercase mb-2">{t('Outros')}</p>
            {otherItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => onClose()}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-gray-300 hover:bg-white/10 hover:text-white transition-all"
                >
                  <Icon size={20} />
                  <span className="flex-1">{t(item.name)}</span>
                  {item.href === '/dashboard/notificacoes' && total > 0 && (
                    <span className="bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {total > 9 ? '9+' : total}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        </nav>

        {/* perfil */}
        <div className="px-3 pb-3">
          <div className="bg-[#24514e] rounded-xl p-3 flex flex-col items-center text-center">
            <div className="relative mb-2">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#3d7a75] to-verde flex items-center justify-center text-dour font-bold text-lg border-2 border-dour/30">
                <Avatar imagem={usuario?.imagem}>{getInitials(usuario?.nome)}</Avatar>
              </div>
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-400 rounded-full border-2 border-[#24514e]"></div>
            </div>
            
            <p className="text-xs font-bold text-white truncate w-full">
              {usuario?.nome || t('Utilizador')}
            </p>
            
            <p className="text-[10px] text-gray-300 mt-0.5">
              {usuario?.tipo === 'admin' ? t('Supervisor') : t('Funcionário')}, 08:00 - 18:00
            </p>
            
            <Link
              href="/dashboard/settings"
              onClick={onClose}
              className="mt-2 w-full bg-verde hover:bg-[#15302e] text-white text-[10px] font-medium py-1.5 rounded-lg transition-all flex items-center justify-center gap-1.5"
            >
              <FiUser size={12} />
              {t('Abrir perfil')}
            </Link>
          </div>
        </div>

        <div className="px-4 pb-2">
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 text-gray-500 hover:text-red-400 text-[10px] font-medium py-1.5 transition-all"
          >
            <FiLogOut size={11} />
            {t('Sair do sistema')}
          </button>
        </div>

        <div className="px-4 pb-3 text-center">
          <p className="text-[9px] text-gray-600">v1.0.0 © 2026</p>
        </div>
      </aside>
    </>
  )
}