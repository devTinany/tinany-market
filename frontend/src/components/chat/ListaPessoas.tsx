'use client'

import { useEffect, useState } from 'react'
import { Check } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { listarPessoas } from '@/services/chat'
import type { PessoaChat } from '@/types'
import Bola from './Bola'

interface ListaPessoasProps {
  onEscolher: (id: number) => void
  // so quando se podem escolher varias
  escolhidas?: number[]
}

export default function ListaPessoas({ onEscolher, escolhidas }: ListaPessoasProps) {
  const [pessoas, setPessoas] = useState<PessoaChat[] | null>(null)
  const [termo, setTermo] = useState('')
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    listarPessoas()
      .then((p) => ativo && setPessoas(p))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as pessoas.')))
    return () => { ativo = false }
  }, [])

  if (!pessoas) return erro ? <Alerta>{erro}</Alerta> : <Carregando />
  const visiveis = pessoas.filter((p) => p.nome.toLowerCase().includes(termo.trim().toLowerCase()))

  return (
    <div>
      <Campo rotulo={t('Procurar pessoa')} type="search" placeholder={t('Nome')} value={termo} onChange={(e) => setTermo(e.target.value)} />
      <ul className="mt-3 space-y-1">
        {visiveis.length === 0 && <li className="py-3 text-sm text-gray-600">{t('Nenhuma pessoa encontrada.')}</li>}
        {visiveis.map((p) => (
          <li key={p.id}>
            <button type="button" aria-pressed={escolhidas?.includes(p.id)} onClick={() => onEscolher(p.id)} className="flex items-center w-full gap-3 p-2 text-left rounded-xl hover:bg-cizento-escuro transition-colors">
              <Bola id={p.id} nome={p.nome} imagem={p.imagem} online={Boolean(p.online)} />
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-semibold text-gray-900 truncate">{p.nome}</span>
                <span className="block text-xs text-gray-600 capitalize">{p.nivel}</span>
              </span>
              {escolhidas && (
                <span className={`flex items-center justify-center w-5 h-5 border rounded ${escolhidas.includes(p.id) ? 'bg-dour border-dour text-white' : 'bg-white border-gray-400'}`}>
                  {escolhidas.includes(p.id) && <Check size={14} />}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
