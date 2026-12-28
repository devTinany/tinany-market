'use client'

import { useEffect, useRef } from 'react'
import { t } from '@/lib/idioma'

interface SeparadoresProps<T extends string> {
  itens: readonly T[]
  ativo: T
  onMudar: (item: T) => void
  // quantos avisos tem cada um
  avisos?: Partial<Record<T, number>>
}

export default function Separadores<T extends string>({ itens, ativo, onMudar, avisos }: SeparadoresProps<T>) {
  const fila = useRef<HTMLDivElement>(null)

  // no telemovel a fila nao cabe toda: poe a vista o que esta escolhido
  useEffect(() => {
    const lista = fila.current
    const botao = lista?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (lista && botao) lista.scrollLeft = botao.offsetLeft - lista.offsetLeft - (lista.clientWidth - botao.offsetWidth) / 2
  }, [ativo])

  return (
    <div ref={fila} role="tablist" className="fila flex gap-6 border-b border-gray-300 max-md:border-0 overflow-x-auto">
      {itens.map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={item === ativo}
          onClick={() => onMudar(item)}
          className={`ficha pb-2.5 text-sm whitespace-nowrap border-b-2 transition-colors ${
            item === ativo ? 'border-dour text-gray-900 font-semibold' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          {t(item)}
          {Boolean(avisos?.[item]) && <span className="ml-1.5 px-1.5 py-0.5 text-xs text-white bg-red-500 rounded-full">{avisos?.[item]}</span>}
        </button>
      ))}
    </div>
  )
}
