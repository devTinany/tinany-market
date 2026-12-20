'use client'

import { useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { guardarCliente } from '@/services/clientes'
import type { Cliente } from '@/types'

interface FormClienteProps {
  cliente: Cliente | null
  onGuardado: (cliente: Cliente) => void
}

export default function FormCliente({ cliente, onGuardado }: FormClienteProps) {
  const [form, setForm] = useState({
    nome: cliente?.nome ?? '',
    telefone: cliente?.telefone ?? '',
    email: cliente?.email ?? '',
    nif: cliente?.nif ?? '',
    endereco: cliente?.endereco ?? '',
  })
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const campo = (nome: keyof typeof form) => ({
    value: form[nome],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [nome]: e.target.value }),
  })

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    try {
      onGuardado(await guardarCliente(form, cliente?.id))
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível guardar o cliente.'))
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Campo rotulo={t('Nome')} {...campo('nome')} maxLength={150} required />
      <div className="grid sm:grid-cols-2 gap-4">
        <Campo rotulo={t('Telefone')} type="tel" {...campo('telefone')} maxLength={20} />
        <Campo rotulo={t('NIF')} {...campo('nif')} maxLength={20} />
      </div>
      <Campo rotulo={t('Email')} type="email" {...campo('email')} maxLength={100} />
      <Campo rotulo={t('Morada')} {...campo('endereco')} maxLength={255} />
      <Alerta>{erro}</Alerta>
      <Botao type="submit" disabled={ocupado} className="w-full">{ocupado ? t('A guardar...') : t('Guardar')}</Botao>
    </form>
  )
}
