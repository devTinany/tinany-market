'use client'

import { useState } from 'react'
import { Sun, Moon, Monitor } from 'lucide-react'

export default function AppearanceSection() {
  const [theme, setTheme] = useState('light')
  const [fontSize, setFontSize] = useState('medium')

  const themes = [
    { id: 'light', label: 'Claro', icon: Sun },
    { id: 'dark', label: 'Escuro', icon: Moon },
    { id: 'system', label: 'Sistema', icon: Monitor },
  ]

  const fontSizes = [
    { id: 'small', label: 'Pequeno' },
    { id: 'medium', label: 'Médio' },
    { id: 'large', label: 'Grande' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Aparência</h2>
        <p className="text-sm text-gray-500 mt-1">Personalize a aparência da aplicação</p>
      </div>

      <div className="bg-white rounded-xl p-6 space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-3">Tema</label>
          <div className="grid grid-cols-3 gap-3">
            {themes.map((t) => {
              const Icon = t.icon
              const isActive = theme === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setTheme(t.id)}
                  className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                    isActive 
                      ? 'border-dour bg-dour/5' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <Icon size={24} className={isActive ? 'text-dour' : 'text-gray-500'} />
                  <span className={`text-sm font-medium ${isActive ? 'text-dour' : 'text-gray-700'}`}>
                    {t.label}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-3">Tamanho da Fonte</label>
          <div className="grid grid-cols-3 gap-3">
            {fontSizes.map((f) => {
              const isActive = fontSize === f.id
              return (
                <button
                  key={f.id}
                  onClick={() => setFontSize(f.id)}
                  className={`p-4 rounded-lg border-2 text-sm font-medium transition-all ${
                    isActive 
                      ? 'border-dour bg-dour/5 text-dour' 
                      : 'border-gray-200 hover:border-gray-300 text-gray-700'
                  }`}
                >
                  {f.label}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-900 mb-3">Cor Principal</label>
          <div className="flex gap-3">
            {['#1a3c3a', '#b78d30', '#dc2626', '#2a9d8f', '#8b5cf6'].map((color) => (
              <button
                key={color}
                className="w-10 h-10 rounded-full border-2 border-white shadow-md hover:scale-110 transition-transform"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        <button className="w-full py-3 bg-dour hover:bg-[#9a7420] text-white font-semibold rounded-lg transition-all">
          Guardar Alterações
        </button>
      </div>
    </div>
  )
}