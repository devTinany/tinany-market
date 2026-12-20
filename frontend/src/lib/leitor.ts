import { useEffect } from 'react'

// um leitor de codigos escreve como um teclado, mas muito depressa, e acaba com Enter
export function useLeitor(aoLer: (codigo: string) => void) {
  useEffect(() => {
    let codigo = ''
    let ultima = 0

    function tecla(e: KeyboardEvent) {
      const alvo = e.target as HTMLElement
      if (alvo.closest?.('input, textarea, select') || e.ctrlKey || e.altKey || e.metaKey) return
      if (e.timeStamp - ultima > 100) codigo = ''

      if (e.key === 'Enter') {
        if (codigo.length < 4) return
        // senao o Enter carregava no botao que tivesse o foco
        e.preventDefault()
        aoLer(codigo)
        codigo = ''
      } else if (/^[A-Za-z0-9-]$/.test(e.key)) {
        codigo += e.key
        ultima = e.timeStamp
      }
    }

    document.addEventListener('keydown', tecla)
    return () => document.removeEventListener('keydown', tecla)
  }, [aoLer])
}
