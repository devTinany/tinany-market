'use client'

import { useState } from 'react'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Sidebar, { menuItems } from './components/sidebar'
import ProfileSection from './components/profileSection'
import NotificationsSection from './components/notificationsSection'
import AppearanceSection from './components/appearanceSection'
import SecuritySection from './components/securitySection'

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile')
  const separador = menuItems.find((m) => m.id === activeTab)?.label ?? ''

  const renderContent = () => {
    switch (activeTab) {
      case 'profile':
        return <ProfileSection />
      case 'notifications':
        return <NotificationsSection />
      case 'appearance':
        return <AppearanceSection />
      case 'security':
        return <SecuritySection />
      default:
        return (
          <div className="bg-white rounded-xl p-12 text-center">
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              {separador}
            </h2>
            <p className="text-gray-500">Esta secção está em desenvolvimento.</p>
          </div>
        )
    }
  }

  return (
    <div className="p-6">
      <CabecalhoPagina titulo="Configurações" caminho={['Configurações', separador]} voltar="/dashboard" />

      <div className="flex flex-col md:flex-row gap-6">
        <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <div className="flex-1 min-w-0">
          {renderContent()}
        </div>
      </div>
    </div>
  )
}