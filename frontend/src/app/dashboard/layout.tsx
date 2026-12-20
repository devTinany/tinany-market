'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { useRouter } from 'next/navigation'
import Sidebar from '@/components/layout/sidebar'
import Navbar from '@/components/layout/navbar'
import Carregando from '@/components/ui/Carregando'
import { useAuth } from '@/context/AuthContext'

const letras = { pequena: '14px', media: '', grande: '18px' }

const consulta = '(prefers-color-scheme: dark)'
function ouvirSistema(avisar: () => void) {
  const lista = window.matchMedia(consulta)
  lista.addEventListener('change', avisar)
  return () => lista.removeEventListener('change', avisar)
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { usuario, carregando } = useAuth()
  const router = useRouter()
  const sistemaEscuro = useSyncExternalStore(ouvirSistema, () => window.matchMedia(consulta).matches, () => false)
  const letra = usuario?.preferencias.letra
  const tema = usuario?.preferencias.tema

  useEffect(() => {
    if (!carregando && !usuario) router.replace('/')
  }, [carregando, usuario, router])

  // os tamanhos do sistema dependem todos da letra da pagina
  useEffect(() => {
    if (!letra) return
    document.documentElement.style.fontSize = letras[letra]
    return () => { document.documentElement.style.fontSize = '' }
  }, [letra])

  if (!usuario) return <Carregando />

  const escuro = tema === 'escuro' || (tema === 'sistema' && sistemaEscuro)

  return (
    <div className="flex h-screen bg-branco overflow-hidden">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className={`flex-1 flex flex-col min-w-0 overflow-hidden bg-branco ${escuro ? 'tema-escuro' : ''}`}>
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
