'use client'

import { useEffect, useState } from 'react'
import { UserPlus, X } from 'lucide-react'
import FormCliente from '@/components/clientes/FormCliente'
import Campo from '@/components/ui/Campo'
import Modal from '@/components/ui/Modal'
import { useVendas } from '@/context/vendas'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { pesquisarClientes } from '@/services/clientes'
import type { Cliente } from '@/types'

export default function EscolherCliente({ opcional = true }: { opcional?: boolean }) {
  const { cliente, escolherCliente, pode } = useVendas()
  const [termo, setTermo] = useState('')
  const [resultado, setResultado] = useState<{ termo: string; clientes: Cliente[]; erro: string } | null>(null)
  const [novo, setNovo] = useState(false)
  const procura = termo.trim()

  useEffect(() => {
    if (!procura) return
    let ativo = true
    const espera = setTimeout(() => {
      pesquisarClientes(procura, 1, 5)
        .then(({ clientes }) => ativo && setResultado({ termo: procura, clientes, erro: '' }))
        .catch((e) => ativo && setResultado({ termo: procura, clientes: [], erro: mensagemErro(e, 'Não foi possível procurar clientes.') }))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [procura])

  function escolher(c: Cliente | null) {
    escolherCliente(c)
    setTermo('')
    setNovo(false)
  }

  if (cliente) {
    return (
      <div>
        <p className="mb-1 text-xs font-medium text-gray-600">{t('Cliente')}</p>
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-white rounded-lg">
          <span className="min-w-0 text-sm font-semibold text-gray-900 truncate">{cliente.nome}</span>
          <button type="button" onClick={() => escolher(null)} aria-label={t('Tirar cliente')} className="p-1.5 rounded-lg hover:bg-gray-100"><X size={16} /></button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <Campo rotulo={opcional ? t('Cliente (opcional)') : t('Cliente')} comNome type="search" placeholder={t('Nome, telefone ou NIF')} value={termo} onChange={(e) => setTermo(e.target.value)} />
      {procura && resultado?.termo === procura && (
        <ul className="overflow-hidden bg-white divide-y divide-gray-200 rounded-lg">
          {resultado.clientes.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => escolher(c)} className="flex justify-between w-full gap-3 px-4 py-2.5 text-sm text-left text-gray-900 hover:bg-gray-100">
                <span className="font-semibold">{c.nome}</span>
                <span className="text-gray-600">{c.telefone}</span>
              </button>
            </li>
          ))}
          {resultado.clientes.length === 0 && <li className="px-4 py-2.5 text-sm text-gray-600">{resultado.erro || t('Nenhum cliente encontrado.')}</li>}
        </ul>
      )}
      {pode('clientes.criar') && (
        <button type="button" onClick={() => setNovo(true)} className="flex items-center gap-2 text-sm font-semibold text-dourado hover:underline"><UserPlus size={16} /> {t('Novo cliente')}</button>
      )}
      <Modal aberto={novo} titulo={t('Novo cliente')} onFechar={() => setNovo(false)}>
        <FormCliente cliente={null} onGuardado={escolher} />
      </Modal>
    </div>
  )
}
