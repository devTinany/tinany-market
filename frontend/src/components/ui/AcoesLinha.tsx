import { Pencil, Trash2 } from 'lucide-react'
import { t } from '@/lib/idioma'

interface AcoesLinhaProps {
  nome: string
  onEditar: () => void
  onEliminar: () => void
}

export default function AcoesLinha({ nome, onEditar, onEliminar }: AcoesLinhaProps) {
  return (
    <>
      <button type="button" onClick={onEditar} aria-label={t('Editar {nome}', { nome })} title={t('Editar')} className="p-2 rounded-lg hover:bg-white"><Pencil size={16} /></button>
      <button type="button" onClick={onEliminar} aria-label={t('Eliminar {nome}', { nome })} title={t('Eliminar')} className="p-2 rounded-lg text-red-600 hover:bg-white"><Trash2 size={16} /></button>
    </>
  )
}
