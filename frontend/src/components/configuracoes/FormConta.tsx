'use client'

import { useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import CampoSenha from '@/components/ui/CampoSenha'
import Interruptor from '@/components/ui/Interruptor'
import Selecao from '@/components/ui/Selecao'
import { useAuth } from '@/context/AuthContext'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { guardarConta } from '@/services/usuarios'
import type { Conta, NivelAcesso } from '@/types'

interface FormContaProps {
  conta: Conta | null
  niveis: NivelAcesso[]
  onGuardada: () => void
}

export default function FormConta({ conta, niveis, onGuardada }: FormContaProps) {
  const { usuario, atualizarUsuario } = useAuth()
  const propria = conta?.id === usuario?.id
  const [form, setForm] = useState({
    nome: conta?.nome ?? '',
    email: conta?.email ?? '',
    senha: '',
    nivel: String(conta?.nivel_acesso_id ?? niveis.find((n) => n.nome === 'caixa')?.id ?? ''),
    bloqueado: Boolean(conta?.bloqueado),
  })
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const campo = (nome: 'nome' | 'email' | 'senha' | 'nivel') => ({
    value: form[nome],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [nome]: e.target.value }),
  })

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    try {
      await guardarConta({ nome: form.nome, email: form.email, senha: form.senha, nivel_acesso_id: Number(form.nivel), bloqueado: form.bloqueado }, conta?.id)
      if (propria) atualizarUsuario({ nome: form.nome.trim(), email: form.email.trim() })
      onGuardada()
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível guardar o utilizador.'))
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Campo rotulo={t('Nome')} {...campo('nome')} maxLength={100} required />
      <Campo rotulo={t('Email')} type="email" {...campo('email')} maxLength={150} autoComplete="off" required />
      <CampoSenha rotulo={conta ? t('Senha nova (vazio para manter)') : t('Senha (mínimo 8 caracteres)')} {...campo('senha')} minLength={8} maxLength={72} autoComplete="new-password" required={!conta} />
      {!propria && (
        <div>
          <Selecao rotulo={t('Nível')} {...campo('nivel')} required opcoes={niveis.map((n) => ({ valor: n.id, texto: t(n.nome) }))} />
          <p className="mt-1 text-xs text-gray-700">{t(niveis.find((n) => String(n.id) === form.nivel)?.descricao ?? '')}</p>
        </div>
      )}
      {conta && !propria && (
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-gray-900">{t('Conta bloqueada')}</p>
            <p className="text-xs text-gray-700">{t('Deixa de entrar, mas as vendas ficam guardadas.')}</p>
          </div>
          <Interruptor ligado={form.bloqueado} onMudar={(bloqueado) => setForm({ ...form, bloqueado })} rotulo={t('Conta bloqueada')} />
        </div>
      )}
      <Alerta>{erro}</Alerta>
      <Botao type="submit" disabled={ocupado} className="w-full">{ocupado ? t('A guardar...') : t('Guardar')}</Botao>
    </form>
  )
}
