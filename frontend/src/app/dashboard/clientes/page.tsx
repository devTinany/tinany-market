'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Pencil, Trash2 } from 'lucide-react'
import FormCliente from '@/components/clientes/FormCliente'
import Alerta from '@/components/ui/Alerta'
import BotaoNovo from '@/components/ui/BotaoNovo'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Confirmar from '@/components/ui/Confirmar'
import { Figura } from '@/components/ui/LinhaMovel'
import Modal from '@/components/ui/Modal'
import Paginacao from '@/components/ui/Paginacao'
import Tabela, { type Coluna } from '@/components/ui/Tabela'
import { formatarKz } from '@/lib/formatos'
import { contar, t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { minhasPermissoes } from '@/services/auth'
import { eliminarCliente, pesquisarClientes } from '@/services/clientes'
import type { Cliente, PaginaClientes } from '@/types'

export default function ClientesPage() {
  const [filtros, setFiltros] = useState({ termo: '', pagina: 1 })
  const [versao, setVersao] = useState(0)
  const [dados, setDados] = useState<PaginaClientes | null>(null)
  const [permissoes, setPermissoes] = useState<string[]>([])
  const [erro, setErro] = useState('')
  const [form, setForm] = useState<{ aberto: boolean; cliente: Cliente | null }>({ aberto: false, cliente: null })
  const [aEliminar, setAEliminar] = useState<Cliente | null>(null)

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
        .then((d) => {
          if (!ativo) return
          // a ultima pagina pode ter ficado vazia
          if (d.clientes.length === 0 && filtros.pagina > 1) {
            setFiltros((f) => ({ ...f, pagina: Math.max(1, d.totalPaginas) }))
            return
          }
          setDados(d)
          setErro('')
        })
        .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar os clientes.')))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [filtros, versao])

  const atualizar = () => setVersao((v) => v + 1)
  const podeEditar = permissoes.includes('clientes.editar')
  const podeEliminar = permissoes.includes('clientes.eliminar')

  const colunas: Coluna<Cliente>[] = [
    { titulo: t('Nome'), mostrar: (c) => <Link href={`/dashboard/clientes/${c.id}`} className="font-semibold hover:underline">{c.nome}</Link> },
    { titulo: t('Telefone'), mostrar: (c) => c.telefone || '-' },
    { titulo: t('Compras'), direita: true, mostrar: (c) => c.num_compras },
    { titulo: t('Total'), direita: true, mostrar: (c) => <span className="whitespace-nowrap">{formatarKz(c.total_gasto)}</span> },
    { titulo: t('Pontos'), direita: true, mostrar: (c) => c.pontos },
  ]
  if (podeEditar || podeEliminar) {
    colunas.push({
      titulo: t('Ações'),
      direita: true,
      mostrar: (c) => (
        <div className="flex justify-end gap-1">
          {podeEditar && <button type="button" onClick={() => setForm({ aberto: true, cliente: c })} aria-label={t('Editar {nome}', { nome: c.nome })} title={t('Editar')} className="p-2 rounded-lg hover:bg-white"><Pencil size={16} /></button>}
          {podeEliminar && <button type="button" onClick={() => setAEliminar(c)} aria-label={t('Eliminar {nome}', { nome: c.nome })} title={t('Eliminar')} className="p-2 rounded-lg text-red-600 hover:bg-white"><Trash2 size={16} /></button>}
        </div>
      ),
    })
  }

  return (
    <div className="px-4 pb-4 md:p-6">
      <CabecalhoPagina titulo={t('Clientes')} caminho={[t('Clientes')]} voltar="/dashboard">
        {permissoes.includes('clientes.criar') && (
          <BotaoNovo onClick={() => setForm({ aberto: true, cliente: null })}>{t('Novo cliente')}</BotaoNovo>
        )}
      </CabecalhoPagina>
      <div className="space-y-5">
        <div className="md:max-w-md">
          <Campo rotulo={t('Pesquisar')} type="search" placeholder={t('Nome, telefone, email ou NIF')} value={filtros.termo} onChange={(e) => setFiltros({ termo: e.target.value, pagina: 1 })} />
        </div>
        <Alerta>{erro}</Alerta>
        {!dados && !erro && <Carregando />}
        {dados && (
          <Cartao>
            <Tabela colunas={colunas} linhas={dados.clientes} chave={(c) => c.id} vazio={t('Nenhum cliente encontrado')}
              movel={(c) => ({
                figura: <Figura>{c.nome.charAt(0).toUpperCase()}</Figura>,
                titulo: c.nome,
                nota: `${c.telefone || c.email || t('Sem contacto')}, ${contar(c.pontos, '{n} ponto', '{n} pontos')}`,
                valor: formatarKz(c.total_gasto),
                porBaixo: contar(c.num_compras, '{n} compra', '{n} compras'),
                href: `/dashboard/clientes/${c.id}`,
              })}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-gray-600">
              <span>{contar(dados.total, '{n} cliente', '{n} clientes')}</span>
              <Paginacao pagina={dados.pagina} total={dados.totalPaginas} onMudar={(pagina) => setFiltros({ ...filtros, pagina })} />
            </div>
          </Cartao>
        )}
      </div>

      <Modal aberto={form.aberto} titulo={form.cliente ? t('Editar cliente') : t('Novo cliente')} onFechar={() => setForm({ aberto: false, cliente: null })}>
        <FormCliente cliente={form.cliente} onGuardado={() => { setForm({ aberto: false, cliente: null }); atualizar() }} />
      </Modal>
      <Confirmar
        aberto={aEliminar !== null}
        titulo={t('Eliminar cliente')}
        texto={t('Eliminar "{nome}"?', { nome: aEliminar?.nome ?? '' })}
        onConfirmar={async () => { if (aEliminar) { await eliminarCliente(aEliminar.id); atualizar() } }}
        onFechar={() => setAEliminar(null)}
      />
    </div>
  )
}
