'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import Confirmar from '@/components/ui/Confirmar'
import Etiqueta from '@/components/ui/Etiqueta'
import { formatarDia } from '@/lib/formatos'
import { contar, t } from '@/lib/idioma'
import { apagarValidade, retirarValidade } from '@/services/produtos'
import type { Validade } from '@/types'

export function EtiquetaPrazo({ dias }: { dias: number }) {
  if (dias < 0) return <Etiqueta texto={contar(-dias, 'Passou há {n} dia', 'Passou há {n} dias')} cor="bg-red-100 text-red-700" />
  if (dias === 0) return <Etiqueta texto={t('Acaba hoje')} cor="bg-red-100 text-red-700" />
  return <Etiqueta texto={contar(dias, 'Falta {n} dia', 'Faltam {n} dias')} cor={dias <= 7 ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'} />
}

interface ValidadesProps {
  validades: Validade[]
  podeEditar: boolean
  onMudou: () => void
}

// as datas que um produto tem na loja, da que acaba primeiro para a ultima
export default function Validades({ validades, podeEditar, onMudou }: ValidadesProps) {
  const [aRetirar, setARetirar] = useState<Validade | null>(null)
  const [aApagar, setAApagar] = useState<Validade | null>(null)
  if (validades.length === 0) return null

  return (
    <div>
      <h3 className="mb-2 text-sm font-semibold text-gray-900">{t('Validades')}</h3>
      <ul className="divide-y divide-gray-300">
        {validades.map((v) => (
          <li key={v.id} className="flex items-center gap-2 py-3 text-sm">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-900">{formatarDia(v.validade)}</p>
              <p className="text-xs text-gray-600">{contar(v.restam, '{n} unidade', '{n} unidades')}</p>
            </div>
            <EtiquetaPrazo dias={v.dias} />
            {podeEditar && v.dias < 0 && <button type="button" onClick={() => setARetirar(v)} className="p-2 font-semibold text-red-600 hover:underline">{t('Retirar')}</button>}
            {podeEditar && <button type="button" onClick={() => setAApagar(v)} aria-label={t('Apagar a validade {data}', { data: formatarDia(v.validade) })} className="p-2 rounded-lg hover:bg-black/5"><X size={16} /></button>}
          </li>
        ))}
      </ul>
      <Confirmar
        aberto={aRetirar !== null}
        titulo={t('Retirar do stock')}
        texto={contar(aRetirar?.restam ?? 0, 'Sai {n} unidade do stock, por estar fora de validade.', 'Saem {n} unidades do stock, por estarem fora de validade.')}
        botao={t('Retirar')}
        onConfirmar={async () => { if (aRetirar) { await retirarValidade(aRetirar); onMudou() } }}
        onFechar={() => setARetirar(null)}
      />
      <Confirmar
        aberto={aApagar !== null}
        titulo={t('Apagar validade')}
        texto={t('Só se apaga a data. O stock fica como está.')}
        onConfirmar={async () => { if (aApagar) { await apagarValidade(aApagar); onMudou() } }}
        onFechar={() => setAApagar(null)}
      />
    </div>
  )
}
