import Simbolo from './Simbolo'
import './entrada.css'

// o simbolo e o nome, enquanto o site abre no telemovel
export default function Abertura({ aSair = false }: { aSair?: boolean }) {
  return (
    <div className={`abertura ${aSair ? 'sai' : ''}`} aria-hidden={aSair}>
      <Simbolo className="simbolo" />
      <p className="nome">Tinany Market</p>
      <p className="frase" suppressHydrationWarning>Ponto de venda para supermercados</p>
      <i />
    </div>
  )
}
