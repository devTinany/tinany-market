'use client'

import { Monitor, Moon, Sun } from 'lucide-react'
import { t } from '@/lib/idioma'
import { BotaoGuardar, Escolha, Seccao } from './Seccao'
import { usePreferencias } from './usePreferencias'

export default function Aparencia() {
  const { form, mudar, guardar, estado } = usePreferencias(['tema', 'letra'])

  return (
    <Seccao titulo={t('Aparência')} texto={t('Escolhe como queres ver o sistema. Só muda na tua conta.')}>
      <form onSubmit={guardar} className="caixa-movel entra p-6 space-y-6 bg-white rounded-xl">
        <Escolha
          titulo={t('Tema')}
          valor={form.tema}
          onMudar={(tema) => mudar({ tema })}
          opcoes={[
            { valor: 'claro', texto: t('Claro'), icone: <Sun size={24} /> },
            { valor: 'escuro', texto: t('Escuro'), icone: <Moon size={24} /> },
            { valor: 'sistema', texto: t('Igual ao dispositivo'), icone: <Monitor size={24} /> },
          ]}
        />
        <Escolha
          titulo={t('Tamanho da letra')}
          valor={form.letra}
          onMudar={(letra) => mudar({ letra })}
          opcoes={[{ valor: 'pequena', texto: t('Pequena') }, { valor: 'media', texto: t('Média') }, { valor: 'grande', texto: t('Grande') }]}
        />
        <BotaoGuardar {...estado} />
      </form>
    </Seccao>
  )
}
