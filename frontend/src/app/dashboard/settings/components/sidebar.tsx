'use client'

import { User, Bell, Palette, ShoppingCart, Shield, Globe, LogOut } from 'lucide-react'

interface SidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
}

const menuItems = [
  { id: 'profile', label: 'Perfil', icon: User },
  { id: 'notifications', label: 'Notificações', icon: Bell },
  { id: 'appearance', label: 'Aparência', icon: Palette },
  { id: 'checkout', label: 'Configurações de Checkout', icon: ShoppingCart },
  { id: 'security', label: 'Segurança', icon: Shield },
  { id: 'language', label: 'Idioma e Região', icon: Globe },
]

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  return (
    <aside className="w-64 bg-gray-100 rounded-xl p-2 h-fit">
      <nav className="space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive 
                  ? 'bg-[#1a3c3a] text-white shadow-md' 
                  : 'text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Icon size={18} />
              {item.label}
            </button>
          )
        })}
        
        <div className="pt-4 mt-4 border-t border-gray-300">
          <button className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 transition-all duration-200">
            <LogOut size={18} />
            Terminar sessão
          </button>
        </div>
      </nav>
    </aside>
  )
}