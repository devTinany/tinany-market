'use client'

import { useState } from 'react'

interface NotificationSetting {
  id: string
  label: string
  push: boolean
  email: boolean
}

export default function NotificationsSection() {
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  
  const [settings, setSettings] = useState<NotificationSetting[]>([
    { id: 'messages', label: 'Novas mensagens', push: true, email: false },
    { id: 'weekly', label: 'Relatório semanal', push: true, email: false },
    { id: 'payment', label: 'Pagamento bem-sucedido', push: false, email: true },
    { id: 'billing', label: 'Alerta de faturação', push: true, email: false },
    { id: 'inventory', label: 'Novo inventário', push: false, email: true },
  ])

  const toggle = (id: string, type: 'push' | 'email') => {
    setSettings(settings.map(s => 
      s.id === id ? { ...s, [type]: !s[type] } : s
    ))
  }

  const handleSave = async () => {
    setSaving(true)
    await new Promise(resolve => setTimeout(resolve, 800))
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Notificações</h2>
        <p className="text-sm text-gray-500 mt-1">Selecione as notificações que deseja receber</p>
      </div>

      <div className="bg-white rounded-xl p-6">
        <div className="grid grid-cols-3 gap-4 pb-3 border-b border-gray-200">
          <div className="text-xs font-semibold text-gray-500 uppercase">Notificações</div>
          <div className="text-xs font-semibold text-gray-500 uppercase text-center">Push</div>
          <div className="text-xs font-semibold text-gray-500 uppercase text-center">Email</div>
        </div>

        <div className="divide-y divide-gray-100">
          {settings.map((setting) => (
            <div key={setting.id} className="grid grid-cols-3 gap-4 py-4 items-center">
              <div className="text-sm font-medium text-gray-900">{setting.label}</div>
              
              <div className="flex justify-center">
                <button
                  onClick={() => toggle(setting.id, 'push')}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    setting.push ? 'bg-dour' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                      setting.push ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex justify-center">
                <button
                  onClick={() => toggle(setting.id, 'email')}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    setting.email ? 'bg-dour' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-md transition-transform ${
                      setting.email ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full mt-6 py-3 bg-dour hover:bg-[#9a7420] text-white font-semibold rounded-lg transition-all duration-200 disabled:opacity-50"
        >
          {saving ? 'A guardar...' : saved ? 'Guardado!' : 'Guardar Alterações'}
        </button>
      </div>
    </div>
  )
}