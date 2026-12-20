'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Campo from '@/components/ui/Campo'
import Cartao from '@/components/ui/Cartao'
import LigacaoWhatsApp from '@/components/ui/LigacaoWhatsApp'
import { linkWhatsApp } from '@/lib/whatsapp'
import { mensagemErro } from '@/services/api'
import { pesquisarClientes } from '@/services/clientes'
import type { Cliente } from '@/types'

export default function EscreverCliente() {
  const [termo, setTermo] = useState('')
  const [clientes, setClientes] = useState<Cliente[] | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    const espera = setTimeout(() => {
      pesquisarClientes(termo.trim(), 1, 5)
        .then((d) => { if (ativo) { setClientes(d.clientes); setErro('') } })
        .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível procurar clientes.')))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [termo])

  return (
    <Cartao>
      <h2 className="mb-4 font-bold text-gray-900">Escrever a um cliente</h2>
      <div className="[&_input]:bg-white">
        <Campo rotulo="Pesquisar" type="search" placeholder="Nome, telefone ou NIF" value={termo} onChange={(e) => setTermo(e.target.value)} />
      </div>
      <Alerta>{erro}</Alerta>
      <ul className="mt-3 divide-y divide-gray-300">
        {clientes?.length === 0 && <li className="py-3 text-sm text-gray-600">Nenhum cliente encontrado.</li>}
        {clientes?.map((c) => (
          <li key={c.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 truncate">{c.nome}</p>
              <p className="text-xs text-gray-600">{c.telefone || 'Sem telefone'}{c.telefone && !linkWhatsApp(c.telefone) && ' (número incompleto)'}</p>
            </div>
            <LigacaoWhatsApp telefone={c.telefone}>Abrir</LigacaoWhatsApp>
          </li>
        ))}
      </ul>
    </Cartao>
  )
}
