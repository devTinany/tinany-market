'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Bell, ChevronRight, DatabaseBackup, Globe, History, LogOut, Palette, Shield, ShoppingCart, User, Users } from 'lucide-react'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import LinhaMovel, { Figura } from '@/components/ui/LinhaMovel'
import { useAuth } from '@/context/AuthContext'
import { t } from '@/lib/idioma'
import Aparencia from './Aparencia'
import Auditoria from './Auditoria'
import Checkout from './Checkout'
import Contas from './Contas'
import Copias from './Copias'
import Idioma from './Idioma'
import Notificacoes from './Notificacoes'
import PerfilPessoal from './PerfilPessoal'
import Seguranca from './Seguranca'

const seccoes = [
  { id: 'perfil', nome: 'Perfil', icone: User, conteudo: PerfilPessoal },
  { id: 'notificacoes', nome: 'Notificações', icone: Bell, conteudo: Notificacoes },
  { id: 'aparencia', nome: 'Aparência', icone: Palette, conteudo: Aparencia },
  { id: 'checkout', nome: 'Configurações de Checkout', curto: 'Pagamentos e recibo', icone: ShoppingCart, conteudo: Checkout, admin: true },
  { id: 'seguranca', nome: 'Segurança', icone: Shield, conteudo: Seguranca },
  { id: 'idioma', nome: 'Idioma e Região', icone: Globe, conteudo: Idioma },
  { id: 'utilizadores', nome: 'Utilizadores', icone: Users, conteudo: Contas, admin: true },
  { id: 'auditoria', nome: 'Auditoria', icone: History, conteudo: Auditoria, admin: true },
  { id: 'copias', nome: 'Cópias de segurança', icone: DatabaseBackup, conteudo: Copias, admin: true },
]

export default function Configuracoes() {
  const router = useRouter()
  const ver = useSearchParams().get('ver')
  const { usuario, logout } = useAuth()
  const visiveis = seccoes.filter((s) => !s.admin || usuario?.tipo === 'admin')
  const atual = visiveis.find((s) => s.id === ver) ?? visiveis[0]
  const Conteudo = atual.conteudo
  // no telemovel escolhe-se primeiro a seccao numa lista
  const escolhida = visiveis.some((s) => s.id === ver)
  const grupos = [
    { titulo: '', lista: visiveis.filter((s) => !s.admin) },
    { titulo: t('Só para o administrador'), lista: visiveis.filter((s) => s.admin) },
  ].filter((g) => g.lista.length > 0)

  return (
    <div className="px-4 pb-4 md:p-6">
      <CabecalhoPagina titulo={t('Configurações')} caminho={[t('Configurações'), t(atual.nome)]} voltar="/dashboard" tituloMovel={escolhida ? t(atual.curto ?? atual.nome) : undefined} voltarMovel={escolhida ? '/dashboard/settings' : undefined} />

      {!escolhida && (
        <div className="space-y-4 md:hidden">
          {grupos.map((g) => (
            <section key={g.titulo}>
              {g.titulo && <h2 className="mb-2 font-bold text-gray-900">{g.titulo}</h2>}
              <ul className="caixa-movel entra sem-margem">
                {g.lista.map(({ id, nome, curto, icone: Icone }) => (
                  <li key={id} className="px-3.5 border-linha not-last:border-b">
                    <LinhaMovel figura={<Figura><Icone size={20} aria-hidden /></Figura>} titulo={t(curto ?? nome)} porBaixo={<ChevronRight size={20} aria-hidden />} href={`/dashboard/settings?ver=${id}`} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <div className={`flex flex-col gap-6 md:flex-row ${escolhida ? '' : 'max-md:hidden'}`}>
        <aside className="hidden md:block p-2 w-64 bg-cizento rounded-xl h-fit">
          <nav className="space-y-1">
            {visiveis.map(({ id, nome, icone: Icone }) => (
              <button
                key={id}
                type="button"
                aria-current={id === atual.id ? 'page' : undefined}
                onClick={() => router.replace(`/dashboard/settings?ver=${id}`, { scroll: false })}
                className={`w-full flex items-center text-left gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  id === atual.id ? 'bg-verde text-white shadow-md' : 'text-gray-700 hover:bg-cizento-escuro'
                }`}
              >
                <Icone size={18} className="shrink-0" />
                {t(nome)}
              </button>
            ))}
            <div className="pt-4 mt-4 border-t border-gray-300">
              <button type="button" onClick={logout} className="flex items-center w-full gap-3 px-4 py-3 text-sm font-medium text-left text-red-600 rounded-lg hover:bg-red-50">
                <LogOut size={18} /> {t('Terminar sessão')}
              </button>
            </div>
          </nav>
        </aside>
        <div className="flex-1 min-w-0"><Conteudo /></div>
      </div>
    </div>
  )
}
