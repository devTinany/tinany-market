'use client'

import { useEffect, useState } from 'react'
import { FileText } from 'lucide-react'
import { t } from '@/lib/idioma'
import { buscarAnexo } from '@/services/chat'
import type { MensagemChat } from '@/types'

// os anexos precisam de sessao, por isso nao se abrem por um endereco normal
export default function Anexo({ mensagem }: { mensagem: MensagemChat }) {
  const [endereco, setEndereco] = useState<string | null>(null)
  const [falhou, setFalhou] = useState(false)
  const nome = mensagem.anexo_nome ?? 'ficheiro'
  const imagem = mensagem.anexo !== 'pdf'

  useEffect(() => {
    if (!imagem) return
    let ativo = true
    let criado: string | null = null
    buscarAnexo(mensagem.id)
      .then((dados) => {
        if (!ativo) return
        criado = URL.createObjectURL(dados)
        setEndereco(criado)
      })
      .catch(() => ativo && setFalhou(true))
    return () => {
      ativo = false
      if (criado) URL.revokeObjectURL(criado)
    }
  }, [mensagem.id, imagem])

  async function descarregar() {
    setFalhou(false)
    try {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(await buscarAnexo(mensagem.id))
      link.download = nome
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    } catch {
      setFalhou(true)
    }
  }

  return (
    <div>
      <button type="button" onClick={descarregar} title={t('Descarregar {nome}', { nome })} className="block max-w-full">
        {imagem ? (
          <span className="flex items-center justify-center w-56 h-40 max-w-full overflow-hidden rounded-lg bg-black/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {endereco && <img src={endereco} alt={nome} className="object-cover w-full h-full" />}
          </span>
        ) : (
          <span className="flex items-center gap-2 px-3 py-2 text-sm font-semibold rounded-lg bg-black/10">
            <FileText size={18} className="shrink-0" />
            <span className="truncate">{nome}</span>
          </span>
        )}
      </button>
      {falhou && <p className="mt-1 text-xs">{t('Não foi possível abrir o ficheiro.')}</p>}
    </div>
  )
}
