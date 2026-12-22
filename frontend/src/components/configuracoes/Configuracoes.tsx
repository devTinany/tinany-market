'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Bell, DatabaseBackup, Globe, History, LogOut, Palette, Shield, ShoppingCart, User, Users } from 'lucide-react'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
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
  { id: 'checkout', nome: 'Configurações de Checkout', icone: ShoppingCart, conteudo: Checkout, admin: true },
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

  return (
    <div className="p-6">
      <CabecalhoPagina titulo={t('Configurações')} caminho={[t('Configurações'), t(atual.nome)]} voltar="/dashboard" />

      <div className="flex flex-col gap-6 md:flex-row">
        <aside className="w-full p-2 md:w-64 bg-cizento rounded-xl h-fit">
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
