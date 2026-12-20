import { t } from '@/lib/idioma'

export default function Etiqueta({ texto, cor }: { texto: string; cor: string }) {
  return <span className={`px-2 py-0.5 text-xs rounded-full whitespace-nowrap ${cor}`}>{t(texto)}</span>
}
