'use client'

import { useState } from 'react'
import { Eye, EyeOff, Shield } from 'lucide-react'

export default function SecuritySection() {
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  const handleChangePassword = async () => {
    if (form.newPassword !== form.confirmPassword) {
      alert('As senhas não coincidem!')
      return
    }
    setSaving(true)
    await new Promise(resolve => setTimeout(resolve, 800))
    setSaving(false)
    setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    alert('Senha alterada com sucesso!')
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Segurança</h2>
        <p className="text-sm text-gray-500 mt-1">Gerir a sua senha e configurações de segurança</p>
      </div>

      <div className="bg-white rounded-xl p-6 space-y-6">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Shield size={20} className="text-dour" />
            Alterar Senha
          </h3>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Senha Atual</label>
            <div className="relative">
              <input
                type={showCurrent ? 'text' : 'password'}
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#e8ecef] border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none pr-10"
              />
              <button
                onClick={() => setShowCurrent(!showCurrent)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
              >
                {showCurrent ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Nova Senha</label>
            <div className="relative">
              <input
                type={showNew ? 'text' : 'password'}
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#e8ecef] border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none pr-10"
              />
              <button
                onClick={() => setShowNew(!showNew)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
              >
                {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Confirmar Nova Senha</label>
            <input
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="w-full px-4 py-2.5 bg-[#e8ecef] border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none"
            />
          </div>

          <button
            onClick={handleChangePassword}
            disabled={saving || !form.currentPassword || !form.newPassword}
            className="w-full py-3 bg-dour hover:bg-[#9a7420] text-white font-semibold rounded-lg transition-all disabled:opacity-50"
          >
            {saving ? 'A atualizar...' : 'Atualizar Senha'}
          </button>
        </div>

        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Sessões Ativas</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <p className="text-sm font-medium text-gray-900">Chrome no Windows</p>
                <p className="text-xs text-gray-500">Luanda, Angola • Sessão atual</p>
              </div>
              <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-medium rounded-full">
                Ativa
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}