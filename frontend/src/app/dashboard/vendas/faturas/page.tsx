import { Suspense } from 'react'
import Carregando from '@/components/ui/Carregando'
import Faturas from '@/components/vendas/Faturas'

export default function FaturasPage() {
  return <Suspense fallback={<Carregando />}><Faturas /></Suspense>
}
