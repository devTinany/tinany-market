import Avatar from '@/components/ui/Avatar'
import { corDe, iniciais } from '@/lib/chat'
import { t } from '@/lib/idioma'

interface BolaProps {
  id: number
  nome: string
  imagem?: string | null
  online?: boolean
  pequena?: boolean
}

// foto ou iniciais, com o ponto verde de quem esta no sistema
export default function Bola({ id, nome, imagem, online = false, pequena = false }: BolaProps) {
  return (
    <span className="relative shrink-0">
      <span className={`flex items-center justify-center font-bold text-white rounded-full ${pequena ? 'w-8 h-8 text-xs' : 'w-11 h-11 text-sm'}`} style={{ backgroundColor: corDe(id) }}>
        <Avatar imagem={imagem}>{iniciais(nome)}</Avatar>
      </span>
      {online && <span role="img" aria-label={t('Online')} className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 rounded-full border-cizento" />}
    </span>
  )
}
