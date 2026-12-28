import type { ReactNode } from 'react'
import { t } from '@/lib/idioma'
import LinhaMovel, { type DadosLinha } from './LinhaMovel'

export interface Coluna<T> {
  titulo: string
  mostrar: (linha: T) => ReactNode
  direita?: boolean
}

interface TabelaProps<T> {
  colunas: Coluna<T>[]
  linhas: T[]
  chave: (linha: T) => string | number
  vazio?: string
  // como cada linha aparece no telemovel
  movel: (linha: T, indice: number) => DadosLinha
}

export default function Tabela<T>({ colunas, linhas, chave, vazio = t('Sem dados'), movel }: TabelaProps<T>) {
  return (
    <>
    <ul className="-my-2 divide-y divide-linha md:hidden">
      {linhas.length === 0 && <li className="py-6 text-center text-gray-500">{vazio}</li>}
      {linhas.map((linha, i) => <li key={chave(linha)}><LinhaMovel {...movel(linha, i)} /></li>)}
    </ul>
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-300">
            {colunas.map((c) => (
              <th key={c.titulo} className={`px-2 pb-3 text-xs font-medium text-gray-500 ${c.direita ? 'text-right' : 'text-left'}`}>{c.titulo}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-300">
          {linhas.length === 0 && (
            <tr><td colSpan={colunas.length} className="py-6 text-center text-gray-400">{vazio}</td></tr>
          )}
          {linhas.map((linha) => (
            <tr key={chave(linha)} className="hover:bg-white/50">
              {colunas.map((c) => (
                <td key={c.titulo} className={`px-2 py-3 text-gray-900 ${c.direita ? 'text-right' : ''}`}>{c.mostrar(linha)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  )
}
