'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import Campo from '@/components/ui/Campo'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { pesquisarProdutos } from '@/services/produtos'
import type { Produto } from '@/types'

type Escolha = Pick<Produto, 'id' | 'nome'>

interface EscolherProdutoProps {
  produto: Escolha | null
  onEscolher: (produto: Escolha | null) => void
}

export default function EscolherProduto({ produto, onEscolher }: EscolherProdutoProps) {
  const [termo, setTermo] = useState('')
  const [resultado, setResultado] = useState<{ termo: string; produtos: Produto[]; erro: string } | null>(null)
  const procura = termo.trim()

  useEffect(() => {
    if (!procura) return
    let ativo = true
    const espera = setTimeout(() => {
      pesquisarProdutos({ nome: procura, categoria_id: '', situacao: '', ordenar: 'nome_asc', pagina: 1, limite: 5 })
        .then(({ produtos }) => ativo && setResultado({ termo: procura, produtos, erro: '' }))
        .catch((e) => ativo && setResultado({ termo: procura, produtos: [], erro: mensagemErro(e, 'Não foi possível procurar produtos.') }))
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [procura])

  if (produto) {
    return (
      <div>
        <p className="mb-1 text-xs font-medium text-gray-600">{t('Produto')}</p>
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-white rounded-lg">
          <span className="min-w-0 text-sm font-semibold text-gray-900 truncate">{produto.nome}</span>
          <button type="button" onClick={() => onEscolher(null)} aria-label={t('Trocar produto')} className="p-1.5 rounded-lg hover:bg-gray-100"><X size={16} /></button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <Campo rotulo={t('Produto')} type="search" placeholder={t('Nome do produto')} value={termo} onChange={(e) => setTermo(e.target.value)} />
      {procura && resultado?.termo === procura && (
        <ul className="overflow-hidden bg-white divide-y divide-gray-200 rounded-lg">
          {resultado.produtos.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => { onEscolher(p); setTermo('') }} className="flex justify-between w-full gap-3 px-4 py-2.5 text-sm text-left text-gray-900 hover:bg-gray-100">
                <span className="font-semibold">{p.nome}</span>
                <span className="text-gray-600 whitespace-nowrap">{formatarKz(p.preco)}</span>
              </button>
            </li>
          ))}
          {resultado.produtos.length === 0 && <li className="px-4 py-2.5 text-sm text-gray-600">{resultado.erro || t('Nenhum produto encontrado.')}</li>}
        </ul>
      )}
    </div>
  )
}
