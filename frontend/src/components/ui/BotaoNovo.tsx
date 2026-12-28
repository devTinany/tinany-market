import { Plus } from 'lucide-react'
import Botao from './Botao'

// no telemovel fica solto, por cima do menu
export default function BotaoNovo({ children, onClick }: { children: string; onClick: () => void }) {
  return (
    <Botao onClick={onClick} className="flex items-center justify-center gap-2 solto max-md:right-4 max-md:rounded-full max-md:h-[52px]"><Plus size={16} /> {children}</Botao>
  )
}
