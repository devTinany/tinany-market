import { t } from './idioma'

// as mesmas do backend, em servicos/ivaService.js
export const taxasIva = () => [14, 7, 5, 0].map((n) => ({ valor: n, texto: n === 0 ? t('Isento (0%)') : `${n}%` }))
