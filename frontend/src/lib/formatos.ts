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
