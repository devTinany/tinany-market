'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { FiPackage, FiSearch, FiShoppingCart, FiUsers, FiX } from 'react-icons/fi'
import { formatarData, formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { pesquisarClientes } from '@/services/clientes'
import { pesquisarProdutos } from '@/services/produtos'
import { listarVendas } from '@/services/vendas'

interface Linha {
  id: number
  link: string
  titulo: string
  nota: string
  valor?: string
}

interface Grupo {
  nome: string
  icone: ReactNode
  linhas: Linha[]
}

// se uma das partes falhar mostram-se as outras
async function pesquisar(termo: string) {
  const [produtos, clientes, vendas] = await Promise.allSettled([
    pesquisarProdutos({ nome: termo, categoria_id: '', situacao: '', ordenar: 'nome_asc', pagina: 1, limite: 4 }),
    pesquisarClientes(termo, 1, 4),
    listarVendas({ pesquisa: termo, status: '', inicio: '', fim: '', pagina: 1, limite: 4 }),
  ])
  if ([produtos, clientes, vendas].every((r) => r.status === 'rejected')) throw new Error('sem resposta')

  const grupos: Grupo[] = [
    {
      nome: t('Produtos'),
      icone: <FiPackage size={16} />,
      linhas: produtos.status !== 'fulfilled' ? [] : produtos.value.produtos.map((p) => ({
        id: p.id, link: `/dashboard/produtos?pesquisa=${encodeURIComponent(p.nome)}`, titulo: p.nome, nota: `${p.categoria_nome ?? t('Sem categoria')}, ${t('{n} em stock', { n: p.estoque })}`, valor: formatarKz(p.preco),
      })),
    },
    {
      nome: t('Clientes'),
      icone: <FiUsers size={16} />,
      linhas: clientes.status !== 'fulfilled' ? [] : clientes.value.clientes.map((c) => ({
        id: c.id, link: `/dashboard/clientes/${c.id}`, titulo: c.nome, nota: c.telefone || c.email || t('Sem contacto'),
      })),
    },
    {
      nome: t('Vendas'),
      icone: <FiShoppingCart size={16} />,
      linhas: vendas.status !== 'fulfilled' ? [] : vendas.value.vendas.map((v) => ({
        id: v.id, link: `/dashboard/vendas/faturas?venda=${v.id}`, titulo: v.numero_venda, nota: `${v.cliente ?? t('Sem cliente')}, ${formatarData(v.data_venda)}`, valor: formatarKz(v.total),
      })),
    },
  ]
  return grupos.filter((g) => g.linhas.length > 0)
}

export default function Pesquisa() {
  const [texto, setTexto] = useState('')
  const [aberta, setAberta] = useState(false)
  const [campoTelemovel, setCampoTelemovel] = useState(false)
  const [resultado, setResultado] = useState<{ termo: string; grupos: Grupo[]; erro: boolean } | null>(null)
  const caixa = useRef<HTMLDivElement>(null)
  const termo = texto.trim()

  useEffect(() => {
    if (!termo) return
    let ativo = true
    const espera = setTimeout(() => {
      pesquisar(termo)
        .then((grupos) => ativo && setResultado({ termo, grupos, erro: false }))
        .catch(() => ativo && setResultado({ termo, grupos: [], erro: true }))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [termo])

  function fechar() {
    setAberta(false)
    setCampoTelemovel(false)
  }

  useEffect(() => {
    const clicarFora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) fechar() }
    document.addEventListener('mousedown', clicarFora)
    return () => document.removeEventListener('mousedown', clicarFora)
  }, [])

  const campo = (classe: string, foco = false) => (
    <div className="flex items-center px-3 py-2 bg-gray-100 rounded-lg focus-within:ring-2 focus-within:ring-dour/30">
      <FiSearch className="text-gray-500 shrink-0" size={18} />
      <input
        type="text"
        placeholder={t('Pesquisar...')}
        aria-label={t('Pesquisar produtos, clientes e vendas')}
        value={texto}
        autoFocus={foco}
        onChange={(e) => { setTexto(e.target.value); setAberta(true) }}
        onFocus={() => setAberta(true)}
        className={`ml-2 text-sm bg-transparent border-none outline-none placeholder-gray-500 ${classe}`}
      />
      {texto && <button type="button" onClick={() => setTexto('')} aria-label={t('Limpar pesquisa')} className="ml-1 text-gray-500 hover:text-gray-700"><FiX size={16} /></button>}
    </div>
  )

  const mostrar = aberta && termo && resultado?.termo === termo

  return (
    <div ref={caixa} className="relative" onKeyDown={(e) => { if (e.key === 'Escape') fechar() }}>
      <button type="button" onClick={() => setCampoTelemovel(!campoTelemovel)} title={t('Pesquisar')} aria-label={t('Pesquisar')} className="p-2 text-gray-600 rounded-lg md:hidden hover:bg-gray-100">
        <FiSearch size={20} />
      </button>
      <div className="hidden md:block">{campo('w-48 lg:w-64')}</div>

      {(campoTelemovel || mostrar) && (
        <div className={`absolute right-0 z-50 mt-2 overflow-hidden bg-white border border-gray-200 shadow-2xl top-full w-[min(24rem,calc(100vw-2rem))] rounded-xl ${mostrar ? '' : 'md:hidden'}`}>
          {campoTelemovel && <div className="p-3 md:hidden">{campo('w-full', true)}</div>}
          {mostrar && (
            <div className="overflow-y-auto max-h-[70vh]">
              {resultado.grupos.length === 0 && (
                <p className="p-6 text-sm text-center text-gray-600">{resultado.erro ? t('Não foi possível pesquisar.') : t('Nada encontrado para "{termo}".', { termo })}</p>
              )}
              {resultado.grupos.map((g) => (
                <section key={g.nome}>
                  <h3 className="px-4 py-2 text-xs font-semibold text-gray-600 uppercase bg-gray-50">{g.nome}</h3>
                  {g.linhas.map((l) => (
                    <Link key={l.id} href={l.link} onClick={() => { fechar(); setTexto('') }} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 focus:bg-gray-100 focus:outline-none">
                      <span className="flex items-center justify-center w-8 h-8 rounded-lg shrink-0 bg-dour/20 text-dourado">{g.icone}</span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-medium text-gray-900 truncate">{l.titulo}</span>
                        <span className="block text-xs text-gray-600 truncate">{l.nota}</span>
                      </span>
                      {l.valor && <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{l.valor}</span>}
                    </Link>
                  ))}
                </section>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
