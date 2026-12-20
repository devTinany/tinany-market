'use client'

import { useState } from 'react'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import { useAuth } from '@/context/AuthContext'
import { Camera, User, Lock, LogOut } from 'lucide-react'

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
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-cizento rounded-xl p-6 space-y-5">
          <div className="flex flex-col items-center">
            <div className="relative">
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-verde to-[#2d5a57] flex items-center justify-center text-white text-4xl font-bold overflow-hidden">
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
            <button className="w-full flex items-center text-left gap-3 px-3 py-2.5 text-sm font-semibold text-gray-900 hover:bg-white/50 rounded-lg transition-colors">
              <User size={16} />
              Informações pessoais
            </button>
            <button className="w-full flex items-center text-left gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-white/50 rounded-lg transition-colors">
              <Lock size={16} />
              Login e Senha
            </button>
            <button
              onClick={logout}
              className="w-full flex items-center text-left gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-white/50 rounded-lg transition-colors"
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
            <Campo rotulo="Nome" type="text" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
            <Campo rotulo="Apelido" type="text" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>

          <Campo rotulo="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />

          <div className="grid grid-cols-2 gap-4">
            <Campo rotulo="Telefone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+244 900 000 000" />
            <Campo rotulo="Data de Nascimento" type="date" value={form.birthDate} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Campo rotulo="Localização" type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Luanda, Angola" />
            <Campo rotulo="Código Postal" type="text" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} />
          </div>

          <Botao onClick={handleSave} disabled={saving} className="w-full">
            {saving ? 'A guardar...' : saved ? 'Guardado!' : 'Guardar Alterações'}
          </Botao>
        </div>
      </div>
    </div>
  )
}