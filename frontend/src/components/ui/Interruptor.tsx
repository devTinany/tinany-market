interface InterruptorProps {
  ligado: boolean
  onMudar: (ligado: boolean) => void
  rotulo: string
}

export default function Interruptor({ ligado, onMudar, rotulo }: InterruptorProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      onClick={() => onMudar(!ligado)}
      className={`relative w-12 h-6 rounded-full transition-colors ${ligado ? 'bg-dour' : 'bg-dour/40'}`}
    >
      <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-[#fff] rounded-full shadow-md transition-transform ${ligado ? 'translate-x-6' : ''}`} />
    </button>
  )
}
