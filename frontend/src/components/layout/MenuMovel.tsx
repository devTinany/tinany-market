'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { House, Menu, Package, ShoppingCart, Users } from 'lucide-react'
import { t } from '@/lib/idioma'
import { estaAtivo } from './sidebar'

export const paginasMenu = [
  { nome: 'Início', href: '/dashboard', icone: House },
  { nome: 'Produtos', href: '/dashboard/produtos', icone: Package },
  { nome: 'Vender', href: '/dashboard/vendas', icone: ShoppingCart },
  { nome: 'Clientes', href: '/dashboard/clientes', icone: Users },
  { nome: 'Mais', href: '/dashboard/mais', icone: Menu },
]

export default function MenuMovel() {
  const pathname = usePathname()
  const encontrada = paginasMenu.findIndex((p) => estaAtivo(p.href, pathname))
  // relatorios, configuracoes e as outras chegam-se pelo Mais
  const atual = encontrada === -1 ? paginasMenu.length - 1 : encontrada

  return (
    <nav aria-label={t('Menu')} className="menu-movel md:hidden">
      <span aria-hidden style={{ transform: `translateX(${atual * 100}%)` }} />
      {paginasMenu.map(({ nome, href, icone: Icone }, i) => (
        <Link key={href} href={href} aria-current={i === atual ? 'page' : undefined}>
          <Icone size={21} aria-hidden /> {t(nome)}
        </Link>
      ))}
    </nav>
  )
}
