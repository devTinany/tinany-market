export function formatarKz(valor: number | string) {
  return `Kz ${Number(valor).toLocaleString('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: 'always',
  })}`
}

export function formatarData(data: string) {
  return new Date(data).toLocaleString('pt-PT', { dateStyle: 'short', timeStyle: 'short' })
}

// para os eixos dos graficos: 12 mil, 1,5 M
export function formatarCurto(valor: number) {
  const numero = (n: number) => n.toLocaleString('pt-PT', { maximumFractionDigits: 1 })
  if (Math.abs(valor) >= 1000000) return `${numero(valor / 1000000)}\u00a0M`
  if (Math.abs(valor) >= 1000) return `${numero(valor / 1000)}\u00a0mil`
  return numero(valor)
}
