import { estadosVenda } from '@/lib/vendas'
import type { EstadoVenda } from '@/types'

export default function Estado({ estado }: { estado: EstadoVenda }) {
  const { texto, cor } = estadosVenda[estado]
  return <span className={`px-2 py-0.5 text-xs rounded-full whitespace-nowrap ${cor}`}>{texto}</span>
}
