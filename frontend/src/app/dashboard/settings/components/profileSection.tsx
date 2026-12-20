'use client'

import { useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { Camera, User, Lock, LogOut, CheckCircle, Calendar } from 'lucide-react'

export default function ProfileSection() {
  const { usuario, logout } = useAuth()
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [form, setForm] = useState({
    firstName: usuario?.nome?.split(' ')[0] || '',
    lastName: usuario?.nome?.split(' ').slice(1).join(' ') || '',
    email: usuario?.email || '',
    phone: '',
    birthDate: '',
    location: '',
    postalCode: '',
    gender: 'male',
  })

  const handleSave = async () => {
    setSaving(true)
    await new Promise((resolve) => setTimeout(resolve, 800))
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <span>Configurações</span>
        <span>&gt;</span>
        <span className="font-semibold text-gray-900">Perfil</span>
      </div>

      <h1 className="text-2xl font-bold text-gray-900">Perfil</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#e8ecef] rounded-xl p-6 space-y-5">
          <div className="flex flex-col items-center">
            <div className="relative">
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-[#1a3c3a] to-[#2d5a57] flex items-center justify-center text-white text-4xl font-bold overflow-hidden">
                {usuario?.nome?.charAt(0).toUpperCase() || 'U'}
              </div>
              <button className="absolute bottom-0 right-0 w-8 h-8 bg-dour rounded-full flex items-center justify-center text-white shadow-lg hover:bg-[#9a7420] transition-colors">
                <Camera size={14} />
              </button>
            </div>

            <h3 className="text-lg font-bold text-gray-900 mt-3">
              {usuario?.nome || 'Utilizador'}
            </h3>
            <p className="text-sm text-gray-500">Em Turno · 6h 42m</p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-300">
            <div className="text-center">
              <p className="text-2xl font-bold text-gray-900">Kz 0</p>
              <p className="text-xs text-gray-500">Vendas do Mês</p>
            </div>
            <div className="text-center border-l border-gray-300">
              <p className="text-2xl font-bold text-gray-900">0</p>
              <p className="text-xs text-gray-500">Pedidos Atendidos</p>
            </div>
          </div>

          <div className="space-y-1 pt-2">
            <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-gray-900 hover:bg-white/50 rounded-lg transition-colors">
              <User size={16} />
              Informações pessoais
            </button>
            <button className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-white/50 rounded-lg transition-colors">
              <Lock size={16} />
              Login e Senha
            </button>
            <button
              onClick={logout}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-white/50 rounded-lg transition-colors"
            >
              <LogOut size={16} />
              Terminar sessão
            </button>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white rounded-xl p-6 space-y-5">
          <h2 className="text-lg font-bold text-gray-900">Informações pessoais</h2>

          <div className="flex gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="gender"
                value="male"
                checked={form.gender === 'male'}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-4 h-4 accent-dour"
              />
              <span className="text-sm text-gray-700">Masculino</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="gender"
                value="female"
                checked={form.gender === 'female'}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-4 h-4 accent-dour"
              />
              <span className="text-sm text-gray-700">Feminino</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Nome</label>
              <input
                type="text"
                value={form.firstName}
                onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#e8ecef] border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Apelido</label>
              <input
                type="text"
                value={form.lastName}
                onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#e8ecef] border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
            <div className="relative">
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#e8ecef] border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour pr-24"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-xs text-green-600 font-medium">
                <CheckCircle size={14} />
                Verificado
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Telefone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+244 900 000 000"
                className="w-full px-4 py-2.5 bg-[#e8ecef] border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Data de Nascimento</label>
              <div className="relative">
                <input
                  type="date"
                  value={form.birthDate}
                  onChange={(e) => setForm({ ...form, birthDate: e.target.value })}
                  className="w-full px-4 py-2.5 bg-[#e8ecef] border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour pr-10"
                />
                <Calendar
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Localização</label>
              <input
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Luanda, Angola"
                className="w-full px-4 py-2.5 bg-[#e8ecef] border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Código Postal</label>
              <input
                type="text"
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                className="w-full px-4 py-2.5 bg-[#e8ecef] border border-transparent rounded-lg text-sm focus:border-dour focus:outline-none focus:ring-1 focus:ring-dour"
              />
            </div>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3 bg-dour hover:bg-[#9a7420] text-white font-semibold rounded-lg transition-all duration-200 disabled:opacity-50"
          >
            {saving ? 'A guardar...' : saved ? 'Guardado!' : 'Guardar Alterações'}
          </button>
        </div>
      </div>
    </div>
  )
}