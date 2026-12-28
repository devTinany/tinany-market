import { t } from '@/lib/idioma'
import Simbolo from './Simbolo'

// tracos de varias larguras, como um codigo de barras; um em cada sete e dourado
const tracos: { x: number; largura: number; altura: number; dourado: boolean }[] = []
for (let x = 0, n = 0; x < 390; n++) {
  const largura = [3, 7, 2, 11, 4, 6, 2, 9][(n * 5) % 8]
  tracos.push({ x, largura, altura: 150 + ((n * 37) % 90), dourado: n % 7 === 3 })
  x += largura + [5, 3, 8, 4, 6][n % 5]
}

// o painel verde que se transforma em envelope
export default function Cimo() {
  return (
    <div className="cimo">
      <svg className="barras" viewBox="0 0 390 240" preserveAspectRatio="none" aria-hidden>
        {tracos.map((traco, i) => <rect key={i} x={traco.x} width={traco.largura} height={traco.altura} className={traco.dourado ? 'dourado' : ''} style={{ animationDelay: `-${((i * 0.37) % 4).toFixed(2)}s` }} />)}
      </svg>
      <div className="marca"><Simbolo /> Tinany Market</div>
      <div className="titulo">
        <h1>{t('Bem-vindo de volta.')}</h1>
        <p>{t('Entra para veres as vendas de hoje.')}</p>
      </div>
      <svg className="aba" viewBox="0 0 128 88" preserveAspectRatio="none" aria-hidden><path d="M0 0l64 50L128 0M0 88l48-50M128 88L80 38" /></svg>
      <Simbolo className="selo" />
    </div>
  )
}
