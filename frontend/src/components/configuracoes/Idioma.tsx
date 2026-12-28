'use client'

import { idiomas, t } from '@/lib/idioma'
import { BotaoGuardar, Escolha, Seccao } from './Seccao'
import type { Preferencias } from '@/types'
import { usePreferencias } from './usePreferencias'

export default function Idioma() {
  const { form, mudar, guardar, estado } = usePreferencias(['idioma', 'formato_data', 'hora_12'])
  const fixos = [[t('Região'), 'Angola'], [t('Moeda'), 'Kwanza (Kz)']]

  return (
    <Seccao titulo={t('Idioma e Região')} texto={t('Escolhe o idioma e como aparecem as datas e as horas. Só muda na tua conta.')}>
      <form onSubmit={guardar} className="caixa-movel entra p-6 space-y-6 bg-white rounded-xl">
        <dl className="grid gap-4 sm:grid-cols-3">
          {fixos.map(([nome, valor]) => (
            <div key={nome}>
              <dt className="text-xs text-gray-600">{nome}</dt>
              <dd className="text-sm font-semibold text-gray-900">{valor}</dd>
            </div>
          ))}
        </dl>
        <div>
          <Escolha
            titulo={t('Idioma')}
            valor={form.idioma}
            onMudar={(idioma) => mudar({ idioma })}
            opcoes={Object.entries(idiomas).map(([valor, texto]) => ({ valor: valor as Preferencias['idioma'], texto }))}
          />
          <p className="mt-2 text-xs text-gray-600">{t('O recibo das tuas vendas sai neste idioma. Os nomes dos produtos ficam como foram escritos.')}</p>
        </div>
        <Escolha
          titulo={t('Formato da data')}
          valor={form.formato_data}
          onMudar={(formato_data) => mudar({ formato_data })}
          opcoes={[{ valor: 'dma', texto: '31/12/2026' }, { valor: 'amd', texto: '2026-12-31' }]}
        />
        <Escolha
          titulo={t('Formato da hora')}
          valor={form.hora_12 ? '12' : '24'}
          onMudar={(v) => mudar({ hora_12: v === '12' })}
          opcoes={[{ valor: '24', texto: '15:30' }, { valor: '12', texto: '03:30 pm' }]}
        />
        <BotaoGuardar {...estado} />
      </form>
    </Seccao>
  )
}
