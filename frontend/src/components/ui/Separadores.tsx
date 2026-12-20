interface SeparadoresProps<T extends string> {
  itens: readonly T[]
  ativo: T
  onMudar: (item: T) => void
}

export default function Separadores<T extends string>({ itens, ativo, onMudar }: SeparadoresProps<T>) {
  return (
    <div role="tablist" className="flex gap-6 border-b border-gray-300 overflow-x-auto">
      {itens.map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={item === ativo}
          onClick={() => onMudar(item)}
          className={`pb-2.5 text-sm whitespace-nowrap border-b-2 transition-colors ${
            item === ativo ? 'border-dour text-gray-900 font-semibold' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          {item}
        </button>
      ))}
    </div>
  )
}
