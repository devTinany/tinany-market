'use client'

import { useAuth } from '@/context/AuthContext'

// o idioma so se conhece no navegador
export default function RecuperacaoLayout({ children }: { children: React.ReactNode }) {
  const { carregando } = useAuth()
  return carregando ? null : children
}
