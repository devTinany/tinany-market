'use client'

import { useEffect, useMemo } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { t } from '@/lib/idioma'
import Foto from './Foto'

const TIPOS = ['image/jpeg', 'image/png', 'image/webp']
const MAXIMO = 2 * 1024 * 1024

interface EscolherImagemProps {
  atual: string | null
  ficheiro: File | null
  onEscolher: (ficheiro: File | null) => void
  onRemover: () => void
  onErro: (mensagem: string) => void
}

export default function EscolherImagem({ atual, ficheiro, onEscolher, onRemover, onErro }: EscolherImagemProps) {
  const previa = useMemo(() => (ficheiro ? URL.createObjectURL(ficheiro) : null), [ficheiro])
  useEffect(() => () => { if (previa) URL.revokeObjectURL(previa) }, [previa])

  function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const novo = e.target.files?.[0]
    e.target.value = ''
    if (!novo) return
    if (!TIPOS.includes(novo.type)) return onErro(t('A imagem tem de ser JPG, PNG ou WEBP.'))
    if (novo.size > MAXIMO) return onErro(t('A imagem não pode passar de 2 MB.'))
    onErro('')
    onEscolher(novo)
  }

  return (
    <div className="flex items-center gap-4">
      {previa ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previa} alt="" className="w-20 h-20 rounded-lg object-cover" />
      ) : (
        <Foto imagem={atual} tamanho={80} />
      )}
      <label className="flex items-center gap-2 px-4 py-2 text-sm bg-cizento rounded-lg cursor-pointer hover:bg-cizento-escuro focus-within:ring-2 focus-within:ring-dour">
        <ImagePlus size={16} /> {t('Escolher imagem')}
        <input type="file" accept={TIPOS.join(',')} onChange={escolher} className="sr-only" />
      </label>
      {(previa || atual) && (
        <button type="button" onClick={() => (ficheiro ? onEscolher(null) : onRemover())} aria-label={t('Remover imagem')} className="p-2 text-red-600 rounded-lg hover:bg-red-50">
          <Trash2 size={16} />
        </button>
      )}
    </div>
  )
}
