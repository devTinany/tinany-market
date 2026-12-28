interface FichasProps {
  rotulo: string
  opcoes: { valor: string; texto: string }[]
  valor: string
  onMudar: (valor: string) => void
}

// filtro de um toque, so no telemovel
export default function Fichas({ rotulo, opcoes, valor, onMudar }: FichasProps) {
  return (
    <div role="group" aria-label={rotulo} className="fila md:hidden">
      {opcoes.map((o) => <button key={o.valor} type="button" aria-pressed={o.valor === valor} onClick={() => onMudar(o.valor)} className="ficha">{o.texto}</button>)}
    </div>
  )
}
