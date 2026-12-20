import { Suspense } from 'react'
import Notificacoes from '@/components/notificacoes/Notificacoes'
import Carregando from '@/components/ui/Carregando'

export default function NotificacoesPage() {
  return <Suspense fallback={<Carregando />}><Notificacoes /></Suspense>
}
