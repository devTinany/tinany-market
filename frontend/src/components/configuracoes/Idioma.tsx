'use client'

import { BotaoGuardar, Escolha, Seccao } from './Seccao'
import { usePreferencias } from './usePreferencias'

export default function Idioma() {
  const { form, mudar, guardar, estado } = usePreferencias(['formato_data', 'hora_12'])
  const fixos = [['Idioma', 'Português'], ['Região', 'Angola'], ['Moeda', 'Kwanza (Kz)']]

  return (
    <Seccao titulo="Idioma e Região" texto="Escolhe como aparecem as datas e as horas. Só muda na tua conta.">
      <form onSubmit={guardar} className="p-6 space-y-6 bg-white rounded-xl">
        <dl className="grid gap-4 sm:grid-cols-3">
          {fixos.map(([nome, valor]) => (
            <div key={nome}>
              <dt className="text-xs text-gray-600">{nome}</dt>
              <dd className="text-sm font-semibold text-gray-900">{valor}</dd>
            </div>
          ))}
        </dl>
        <Escolha
          titulo="Formato da data"
          valor={form.formato_data}
          onMudar={(formato_data) => mudar({ formato_data })}
          opcoes={[{ valor: 'dma', texto: '31/12/2026' }, { valor: 'amd', texto: '2026-12-31' }]}
        />
        <Escolha
          titulo="Formato da hora"
          valor={form.hora_12 ? '12' : '24'}
          onMudar={(v) => mudar({ hora_12: v === '12' })}
          opcoes={[{ valor: '24', texto: '15:30' }, { valor: '12', texto: '03:30 pm' }]}
        />
        <BotaoGuardar {...estado} />
      </form>
    </Seccao>
  )
}
