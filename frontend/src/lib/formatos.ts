import { t } from './idioma'
import { lerPreferencias } from './sessao'

export function formatarKz(valor: number | string) {
  return `Kz ${Number(valor).toLocaleString('pt-PT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: 'always',
  })}`
}

// dia no formato que a pessoa escolheu nas configuracoes
export function formatarDia(data: string | Date) {
  // so com a data, o navegador lia em hora universal
  const d = typeof data === 'string' && data.length === 10 ? new Date(`${data}T00:00`) : new Date(data)
  if (lerPreferencias().formato_data === 'amd') return d.toLocaleDateString('sv')
  return d.toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export function formatarHora(data: string | Date) {
  return new Date(data).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: lerPreferencias().hora_12 })
}

export function formatarData(data: string | Date) {
  return `${formatarDia(data)}, ${formatarHora(data)}`
}

// nas vendas de hoje basta a hora
export function formatarRecente(data: string | Date) {
  return new Date(data).toDateString() === new Date().toDateString() ? formatarHora(data) : formatarData(data)
}

// para os eixos dos graficos: 12 mil, 1,5 M
export function formatarCurto(valor: number) {
  const numero = (n: number) => n.toLocaleString('pt-PT', { maximumFractionDigits: 1 })
  if (Math.abs(valor) >= 1000000) return `${numero(valor / 1000000)}\u00a0M`
  if (Math.abs(valor) >= 1000) return `${numero(valor / 1000)}\u00a0${t('mil')}`
  return numero(valor)
}
