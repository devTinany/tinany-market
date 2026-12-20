'use client'

import { useAuth } from '@/context/AuthContext'
import { User, Bell, Palette, ShoppingCart, Shield, Globe, LogOut } from 'lucide-react'

interface SidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

export const menuItems = [
  { id: 'profile', label: 'Perfil', icon: User },
  { id: 'notifications', label: 'Notificações', icon: Bell },
  { id: 'appearance', label: 'Aparência', icon: Palette },
  { id: 'checkout', label: 'Configurações de Checkout', icon: ShoppingCart },
  { id: 'security', label: 'Segurança', icon: Shield },
  { id: 'language', label: 'Idioma e Região', icon: Globe },
]

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const { logout } = useAuth()

  return (
    <aside className="w-full md:w-64 bg-cizento rounded-xl p-2 h-fit">
      <nav className="space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center text-left gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive 
                  ? 'bg-verde text-white shadow-md' 
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Icon size={18} />
              {item.label}
            </button>
          )
        })}
        
        <div className="pt-4 mt-4 border-t border-gray-300">
          <button onClick={logout} className="w-full flex items-center text-left gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-all duration-200">
            <LogOut size={18} />
            Terminar sessão
          </button>
        </div>
      </nav>
    </aside>
  )
}