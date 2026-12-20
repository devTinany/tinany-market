import type { ReactNode } from 'react'
import Janela from './Janela'

interface ModalProps {
  aberto: boolean
  titulo: string
  onFechar: () => void
  children: ReactNode
}

export default function Modal({ aberto, ...props }: ModalProps) {
  return <Janela aberta={aberto} {...props} className="m-auto w-[calc(100%-2rem)] max-w-lg max-h-[90vh] rounded-2xl bg-branco" />
}
