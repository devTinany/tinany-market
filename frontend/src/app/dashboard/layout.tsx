'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import MenuMovel from '@/components/layout/MenuMovel'
import Sidebar from '@/components/layout/sidebar'
import Navbar from '@/components/layout/navbar'
import SemRede from '@/components/layout/SemRede'
import Carregando from '@/components/ui/Carregando'
import { useAuth } from '@/context/AuthContext'

const letras = { pequena: '14px', media: '', grande: '18px' }

const consulta = '(prefers-color-scheme: dark)'
function ouvirSistema(avisar: () => void) {
  const lista = window.matchMedia(consulta)
  lista.addEventListener('change', avisar)
  return () => lista.removeEventListener('change', avisar)
}

function Conteudo({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const parametros = useSearchParams()
  // a conversa aberta fica com o ecra todo do telemovel
  const aConversar = pathname === '/dashboard/notificacoes' && parametros.has('conversa')

  return (
    <>
      <main className={`flex-1 overflow-y-auto ${aConversar ? '' : 'max-md:pb-[calc(100px+env(safe-area-inset-bottom))]'}`}>{children}</main>
      {!aConversar && <MenuMovel />}
    </>
  )
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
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
    <div className="flex h-dvh bg-branco overflow-hidden">
      <Sidebar />

      <div className={`flex-1 flex flex-col min-w-0 overflow-hidden bg-branco ${escuro ? 'tema-escuro' : ''}`}>
        <Navbar />
        <SemRede />

        <Conteudo>{children}</Conteudo>
      </div>
    </div>
  )
}
