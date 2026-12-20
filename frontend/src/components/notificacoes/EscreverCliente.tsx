'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Paginacao from '@/components/ui/Paginacao'
import { contar, t } from '@/lib/idioma'
import { linkWhatsApp } from '@/lib/whatsapp'
import { mensagemErro } from '@/services/api'
import { minhasPermissoes } from '@/services/auth'
import { pesquisarClientes } from '@/services/clientes'
import type { Cliente, PaginaClientes } from '@/types'
import FormMensagem from './FormMensagem'

type Escolha = { cliente: Cliente | null; termo: string }

export default function EscreverCliente() {
  const [filtros, setFiltros] = useState({ termo: '', pagina: 1 })
  const [versao, setVersao] = useState(0)
  const [dados, setDados] = useState<PaginaClientes | null>(null)
  const [permissoes, setPermissoes] = useState<string[]>([])
  const [escolha, setEscolha] = useState<Escolha | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    minhasPermissoes()
      .then((p) => ativo && setPermissoes(p))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as permissões.')))
    return () => { ativo = false }
  }, [])

  useEffect(() => {
    let ativo = true
    const espera = setTimeout(() => {
      pesquisarClientes(filtros.termo.trim(), filtros.pagina)
        .then((d) => { if (ativo) { setDados(d); setErro('') } })
        .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar os clientes.')))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [filtros, versao])

  const termo = filtros.termo.trim()

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2 [&>*]:min-w-0">
      <Cartao className={escolha ? 'hidden lg:block' : ''}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="font-bold text-gray-900">{t('Escrever a um cliente')}</h2>
          {permissoes.includes('clientes.criar') && (
            <Botao onClick={() => setEscolha({ cliente: null, termo })} className="flex items-center gap-2"><Plus size={16} /> {t('Novo cliente')}</Botao>
          )}
        </div>
        <div className="mb-3 [&_input]:bg-white">
          <Campo rotulo={t('Pesquisar')} type="search" placeholder={t('Nome, telefone ou NIF')} value={filtros.termo} onChange={(e) => setFiltros({ termo: e.target.value, pagina: 1 })} />
        </div>
        <Alerta>{erro}</Alerta>
        {!dados && !erro && <Carregando />}
        {dados?.clientes.length === 0 && <p className="py-3 text-sm text-gray-600">{t('Nenhum cliente encontrado.')}</p>}
        <ul className="divide-y divide-gray-300">
          {dados?.clientes.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setEscolha({ cliente: c, termo: '' })}
                aria-pressed={escolha?.cliente?.id === c.id}
                className={`block w-full px-2 py-3 text-left rounded-lg ${escolha?.cliente?.id === c.id ? 'bg-dour' : 'hover:bg-white'}`}
              >
                <span className="block">
                  <span className="block text-sm font-semibold text-gray-900 truncate">{c.nome}</span>
                  <span className="block text-xs text-gray-900">{c.telefone || t('Sem telefone')}{c.telefone && !linkWhatsApp(c.telefone) && t(' (número incompleto)')}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        {dados && dados.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 text-sm text-gray-600">
            <span>{contar(dados.total, '{n} cliente', '{n} clientes')}</span>
            <Paginacao pagina={dados.pagina} total={dados.totalPaginas} onMudar={(pagina) => setFiltros({ ...filtros, pagina })} />
          </div>
        )}
      </Cartao>

      {escolha ? (
        <div>
          <Botao variante="secundario" onClick={() => setEscolha(null)} className="mb-4 lg:hidden">{t('Voltar à lista')}</Botao>
          <FormMensagem
            key={escolha.cliente?.id ?? `novo ${escolha.termo}`}
            cliente={escolha.cliente}
            termo={escolha.termo}
            podeEditar={permissoes.includes(escolha.cliente ? 'clientes.editar' : 'clientes.criar')}
            onEscolher={(cliente) => setEscolha({ cliente, termo: '' })}
            onGuardado={() => setVersao((v) => v + 1)}
          />
        </div>
      ) : (
        <p className="hidden text-sm text-gray-600 lg:block">{t('Escolhe um cliente para lhe escrever.')}</p>
      )}
    </div>
  )
}
