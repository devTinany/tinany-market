'use client'

import { Monitor, Moon, Sun } from 'lucide-react'
import { BotaoGuardar, Escolha, Seccao } from './Seccao'
import { usePreferencias } from './usePreferencias'

export default function Aparencia() {
  const { form, mudar, guardar, estado } = usePreferencias(['tema', 'letra'])

  return (
    <Seccao titulo="Aparência" texto="Escolhe como queres ver o sistema. Só muda na tua conta.">
      <form onSubmit={guardar} className="p-6 space-y-6 bg-white rounded-xl">
        <Escolha
          titulo="Tema"
          valor={form.tema}
          onMudar={(tema) => mudar({ tema })}
          opcoes={[
            { valor: 'claro', texto: 'Claro', icone: <Sun size={24} /> },
            { valor: 'escuro', texto: 'Escuro', icone: <Moon size={24} /> },
            { valor: 'sistema', texto: 'Igual ao dispositivo', icone: <Monitor size={24} /> },
          ]}
        />
        <Escolha
          titulo="Tamanho da letra"
          valor={form.letra}
          onMudar={(letra) => mudar({ letra })}
          opcoes={[{ valor: 'pequena', texto: 'Pequena' }, { valor: 'media', texto: 'Média' }, { valor: 'grande', texto: 'Grande' }]}
        />
        <BotaoGuardar {...estado} />
      </form>
    </Seccao>
  )
}
