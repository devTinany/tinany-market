import type { Preferencias, Usuario } from '@/types'

export const preferenciasPadrao: Preferencias = {
  tema: 'claro',
  letra: 'media',
  avisar_stock: true,
  avisar_mensagens: true,
  sino_toca: true,
  formato_data: 'dma',
  hora_12: false,
  idioma: 'pt',
}

export function lerUsuario(texto: string | null | undefined): Usuario | null {
  if (!texto) return null
  try {
    const usuario = JSON.parse(texto)
    return { ...usuario, preferencias: { ...preferenciasPadrao, ...usuario.preferencias } }
  } catch {
    return null
  }
}

let ultimo: { texto: string | null; preferencias: Preferencias } = { texto: null, preferencias: preferenciasPadrao }

// para quem esta fora dos componentes
export function lerPreferencias() {
  if (typeof window === 'undefined') return preferenciasPadrao
  const texto = localStorage.getItem('usuario')
  if (texto !== ultimo.texto) ultimo = { texto, preferencias: lerUsuario(texto)?.preferencias ?? preferenciasPadrao }
  return ultimo.preferencias
}
