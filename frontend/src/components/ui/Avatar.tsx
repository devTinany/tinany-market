import Image from 'next/image'
import { urlImagem } from '@/services/imagens'

// enche o circulo onde for posto; sem foto mostra as iniciais
export default function Avatar({ imagem, children }: { imagem?: string | null; children: React.ReactNode }) {
  if (!imagem) return <>{children}</>
  return <Image src={urlImagem(imagem)} alt="" width={120} height={120} unoptimized className="object-cover w-full h-full rounded-full" />
}
