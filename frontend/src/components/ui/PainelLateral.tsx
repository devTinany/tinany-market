import type { ReactNode } from 'react'
import Janela from './Janela'

interface PainelLateralProps {
  aberto: boolean
  titulo: string
  onFechar: () => void
  children: ReactNode
}

export default function PainelLateral({ aberto, ...props }: PainelLateralProps) {
  return <Janela aberta={aberto} {...props} className="ml-auto mr-0 my-0 w-full max-w-md h-dvh max-h-dvh md:rounded-l-3xl bg-cizento [&_input]:bg-white [&_select]:bg-white" />
}
