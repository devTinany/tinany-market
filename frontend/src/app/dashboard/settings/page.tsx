'use client'

import { useState } from 'react'
import { ArrowLeft, Bell } from 'lucide-react'
import Link from 'next/link'
import Sidebar from './components/sidebar'
import ProfileSection from './components/profileSection'
import NotificationsSection from './components/notificationsSection'
import AppearanceSection from './components/appearanceSection'
import SecuritySection from './components/securitySection'

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile')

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
              {activeTab === 'checkout' && 'Configurações de Checkout'}
              {activeTab === 'language' && 'Idioma e Região'}
            </h2>
            <p className="text-gray-500">Esta secção está em desenvolvimento.</p>
          </div>
        )
    }
  }

  return (
    <div className="min-h-screen bg-[#f5f5f5] p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard" className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <p className="text-xs text-gray-500">Configurações &gt; {activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}</p>
            <h1 className="text-2xl font-bold text-gray-900">Configurações</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button className="relative p-2 hover:bg-gray-200 rounded-lg transition-colors">
            <Bell size={20} />
            <span className="absolute top-1 right-1 w-2 h-2 bg-dour rounded-full"></span>
          </button>
          <button className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
            <div className="flex gap-1">
              <span className="w-1 h-1 bg-gray-600 rounded-full"></span>
              <span className="w-1 h-1 bg-gray-600 rounded-full"></span>
              <span className="w-1 h-1 bg-gray-600 rounded-full"></span>
            </div>
          </button>
        </div>
      </div>

      <div className="flex gap-6">
        <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
        <div className="flex-1">
          {renderContent()}
        </div>
      </div>
    </div>
  )
}