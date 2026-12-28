import { useSyncExternalStore } from 'react'

// o mesmo limite do "md" nos estilos
const consulta = '(width < 48rem)'

function ouvir(avisar: () => void) {
  const lista = window.matchMedia(consulta)
  lista.addEventListener('change', avisar)
  return () => lista.removeEventListener('change', avisar)
}

// so para o que nao se resolve com estilos
export const useTelemovel = () => useSyncExternalStore(ouvir, () => window.matchMedia(consulta).matches, () => false)
