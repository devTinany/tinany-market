import Etiqueta from '@/components/ui/Etiqueta'
import { estadosVenda } from '@/lib/vendas'
import type { EstadoVenda } from '@/types'

export default function Estado({ estado }: { estado: EstadoVenda }) {
  return <Etiqueta {...estadosVenda[estado]} />
}
