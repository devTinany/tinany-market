'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeft, Bell, Search } from 'lucide-react'
import { useNotificacoes } from '@/context/notificacao'
import { t } from '@/lib/idioma'
import { paginasMenu } from './MenuMovel'

interface TopoProps {
  titulo: string
  nota?: ReactNode
  // so para o nome da loja
  dourado?: boolean
  // endereco, ou o que fazer quando a volta e na mesma pagina
  voltar?: string | (() => void)
}

const botao = 'relative flex items-center justify-center w-11 h-11 rounded-xl shrink-0 text-gray-900 active:bg-cizento'

// cabecalho das paginas no telemovel
export default function Topo({ titulo, nota, dourado, voltar }: TopoProps) {
  const pathname = usePathname()
  const { total, aTocar } = useNotificacoes()
  const naRaiz = paginasMenu.some((p) => p.href === pathname) && typeof voltar !== 'function'
  // o que nao esta no menu de baixo volta para o Mais
  const destino = voltar === '/dashboard' ? '/dashboard/mais' : voltar

  return (
    <header className="sticky top-0 z-10 flex items-center gap-1 px-4 pb-3 -mx-4 bg-branco pt-[calc(12px+env(safe-area-inset-top))] md:hidden">
      {!naRaiz && typeof destino === 'string' && <Link href={destino} aria-label={t('Voltar')} className={`${botao} -ml-3`}><ArrowLeft size={20} /></Link>}
      {typeof destino === 'function' && <button type="button" onClick={destino} aria-label={t('Voltar')} className={`${botao} -ml-3`}><ArrowLeft size={20} /></button>}
      <div className="flex-1 min-w-0">
        <h1 className={`text-[1.375rem] font-bold leading-tight truncate ${dourado ? 'text-[#a87f24]' : 'text-gray-900'}`}>{titulo}</h1>
        {nota && <div className="mt-0.5 text-[13px] text-gray-600">{nota}</div>}
      </div>
      {pathname !== '/dashboard/pesquisa' && naRaiz && <Link href="/dashboard/pesquisa" aria-label={t('Pesquisar')} className={botao}><Search size={20} /></Link>}
      {pathname !== '/dashboard/notificacoes' && (
        <Link href="/dashboard/notificacoes" aria-label={`${t('Notificações')}: ${total}`} className={`${botao} -mr-2`}>
          <Bell size={20} className={aTocar ? 'animate-shake' : ''} />
          {total > 0 && <span className="absolute top-1.5 right-1 min-w-[17px] h-[17px] px-1 text-[11px] leading-[17px] text-center text-white bg-red-700 rounded-full">{total > 99 ? '99+' : total}</span>}
        </Link>
      )}
    </header>
  )
}
