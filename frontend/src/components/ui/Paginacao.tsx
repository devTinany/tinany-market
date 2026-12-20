import Botao from './Botao'

interface PaginacaoProps {
  pagina: number
  total: number
  onMudar: (pagina: number) => void
}

export default function Paginacao({ pagina, total, onMudar }: PaginacaoProps) {
  if (total <= 1) return null
  return (
    <div className="flex items-center gap-3 text-sm text-gray-600">
      <Botao disabled={pagina <= 1} onClick={() => onMudar(pagina - 1)}>Anterior</Botao>
      <span>{pagina} de {total}</span>
      <Botao disabled={pagina >= total} onClick={() => onMudar(pagina + 1)}>Seguinte</Botao>
    </div>
  )
}
