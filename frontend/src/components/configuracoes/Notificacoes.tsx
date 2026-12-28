'use client'

import Interruptor from '@/components/ui/Interruptor'
import { useNotificacoes } from '@/context/notificacao'
import { t } from '@/lib/idioma'
import { BotaoGuardar, Seccao } from './Seccao'
import { usePreferencias } from './usePreferencias'

const avisos = [
  { campo: 'avisar_stock', nome: 'Stock baixo', texto: 'O sino fica vermelho com produtos em stock baixo ou esgotados' },
  { campo: 'avisar_mensagens', nome: 'Novas mensagens', texto: 'O sino fica vermelho com mensagens da equipa ou do WhatsApp por ler' },
  { campo: 'sino_toca', nome: 'Sino a tocar', texto: 'O sino abana enquanto houver avisos' },
] as const

const campos = avisos.map((a) => a.campo)

export default function Notificacoes() {
  const { form, mudar, guardar, estado } = usePreferencias(campos)
  const { atualizar } = useNotificacoes()

  return (
    <Seccao titulo={t('Notificações')} texto={t('Escolhe os avisos que queres receber. Só muda na tua conta.')}>
      <form onSubmit={async (e) => { await guardar(e); await atualizar() }} className="caixa-movel entra p-6 space-y-6 bg-white rounded-xl">
        <ul className="divide-y divide-gray-200">
          {avisos.map(({ campo, nome, texto }) => (
            <li key={campo} className="flex items-center justify-between gap-4 py-4">
              <div>
                <p className="text-sm font-medium text-gray-900">{t(nome)}</p>
                <p className="text-xs text-gray-600">{t(texto)}</p>
              </div>
              <span className="shrink-0"><Interruptor ligado={form[campo]} onMudar={(v) => mudar({ [campo]: v })} rotulo={t(nome)} /></span>
            </li>
          ))}
        </ul>
        <BotaoGuardar {...estado} />
      </form>
    </Seccao>
  )
}
