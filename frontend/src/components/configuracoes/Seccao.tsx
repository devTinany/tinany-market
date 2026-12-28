import type { ReactNode } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import { t } from '@/lib/idioma'

export function Seccao({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h2 className="text-2xl max-md:hidden font-bold text-gray-900">{titulo}</h2>
        <p className="mt-1 text-sm text-gray-600">{texto}</p>
      </div>
      {children}
    </div>
  )
}

interface BotaoGuardarProps {
  erro: string
  ocupado: boolean
  guardado: boolean
  texto?: string
}

export function BotaoGuardar({ erro, ocupado, guardado, texto = t('Guardar Alterações') }: BotaoGuardarProps) {
  return (
    <div className="space-y-3">
      <Alerta>{erro}</Alerta>
      {guardado && <p role="status" className="px-4 py-3 text-sm text-green-800 bg-green-100 rounded-lg">{t('Alterações guardadas.')}</p>}
      <Botao type="submit" disabled={ocupado} className="w-full">{ocupado ? t('A guardar...') : texto}</Botao>
    </div>
  )
}

interface EscolhaProps<T extends string> {
  titulo: string
  valor: T
  opcoes: { valor: T; texto: string; icone?: ReactNode }[]
  onMudar: (valor: T) => void
}

export function Escolha<T extends string>({ titulo, valor, opcoes, onMudar }: EscolhaProps<T>) {
  return (
    <div role="group" aria-label={titulo}>
      <p className="mb-3 text-sm font-semibold text-gray-900">{titulo}</p>
      <div className={`grid grid-cols-2 gap-3 max-md:gap-2 sm:grid-cols-3 ${opcoes.length === 3 ? 'max-md:grid-cols-3' : ''}`}>
        {opcoes.map((o) => (
          <button
            key={o.valor}
            type="button"
            aria-pressed={o.valor === valor}
            onClick={() => onMudar(o.valor)}
            className={`flex flex-col items-center justify-center gap-2 p-4 max-md:px-1.5 max-md:text-[13px] text-sm font-medium rounded-lg border-2 transition-colors ${
              o.valor === valor ? 'border-dour text-dourado' : 'border-gray-200 text-gray-700 hover:border-gray-300'
            }`}
          >
            {o.icone}
            {o.texto}
          </button>
        ))}
      </div>
    </div>
  )
}
