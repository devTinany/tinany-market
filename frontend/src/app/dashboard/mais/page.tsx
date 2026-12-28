'use client'

import { BarChart3, Bell, ChevronRight, CircleHelp, LogOut, ReceiptText, Settings, Wallet } from 'lucide-react'
import Topo from '@/components/layout/Topo'
import Avatar from '@/components/ui/Avatar'
import LinhaMovel, { Figura } from '@/components/ui/LinhaMovel'
import { useAuth } from '@/context/AuthContext'
import { useNotificacoes } from '@/context/notificacao'
import { contar, t } from '@/lib/idioma'

const grupos = [
  [
    { nome: 'Faturas', href: '/dashboard/vendas/faturas', icone: ReceiptText },
    { nome: 'Caixa', href: '/dashboard/vendas/caixa', icone: Wallet },
    { nome: 'Relatórios', href: '/dashboard/relatorios', icone: BarChart3 },
    { nome: 'Notificações', href: '/dashboard/notificacoes', icone: Bell },
  ],
  [
    { nome: 'Configurações', href: '/dashboard/settings', icone: Settings },
    { nome: 'Suporte', href: '/dashboard/suporte', icone: CircleHelp },
  ],
]

const seta = <ChevronRight size={20} aria-hidden />

export default function MaisPage() {
  const { usuario, logout } = useAuth()
  const { total } = useNotificacoes()

  return (
    <div className="px-4 pb-4 md:p-6 md:max-w-md">
      <Topo titulo={t('Mais')} />
      <div className="space-y-3.5">
        <div className="caixa-movel entra sem-margem">
          <div className="px-3.5">
            <LinhaMovel
              figura={<Figura><Avatar imagem={usuario?.imagem}>{usuario?.nome.charAt(0).toUpperCase()}</Avatar></Figura>}
              titulo={usuario?.nome}
              nota={usuario?.tipo === 'admin' ? t('Supervisor') : t('Funcionário')}
              porBaixo={seta}
              href="/dashboard/settings?ver=perfil"
            />
          </div>
        </div>
        {grupos.map((grupo) => (
          <ul key={grupo[0].href} className="caixa-movel entra sem-margem">
            {grupo.map(({ nome, href, icone: Icone }) => (
              <li key={href} className="px-3.5 border-linha not-last:border-b">
                <LinhaMovel
                  figura={<Figura><Icone size={20} aria-hidden /></Figura>}
                  titulo={t(nome)}
                  nota={nome === 'Notificações' && total > 0 ? contar(total, '{n} aviso', '{n} avisos') : undefined}
                  porBaixo={seta}
                  href={href}
                />
              </li>
            ))}
          </ul>
        ))}
        <button type="button" onClick={logout} className="flex items-center justify-center w-full gap-2 font-semibold text-red-700 min-h-12"><LogOut size={18} aria-hidden /> {t('Terminar sessão')}</button>
      </div>
    </div>
  )
}
