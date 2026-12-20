import { Suspense } from 'react'
import Configuracoes from '@/components/configuracoes/Configuracoes'
import Carregando from '@/components/ui/Carregando'

export default function SettingsPage() {
  return <Suspense fallback={<Carregando />}><Configuracoes /></Suspense>
}
