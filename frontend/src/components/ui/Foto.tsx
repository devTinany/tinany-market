import Image from 'next/image'
import { Package } from 'lucide-react'
import { urlImagem } from '@/services/imagens'

interface FotoProps {
  imagem: string | null
  tamanho: number
}

// sem imagem mostra um icone
export default function Foto({ imagem, tamanho }: FotoProps) {
  return (
    <div style={{ width: tamanho, height: tamanho }} className="shrink-0 rounded-lg bg-white/70 max-md:bg-cizento flex items-center justify-center overflow-hidden">
      {imagem ? (
        <Image src={urlImagem(imagem)} alt="" width={tamanho} height={tamanho} unoptimized className="w-full h-full object-cover" />
      ) : (
        <Package size={tamanho * 0.45} className="text-gray-400" />
      )}
    </div>
  )
}
