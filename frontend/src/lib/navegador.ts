import { t } from './idioma'

// "Chrome no Windows" a partir do que o navegador envia
export function nomeNavegador(texto: string | null) {
  const agente = texto ?? ''
  const procurar = (lista: [RegExp, string][]) => lista.find(([regra]) => regra.test(agente))?.[1]
  const navegador = procurar([[/Edg/, t('Edge')], [/OPR|Opera/, t('Opera')], [/Firefox/, t('Firefox')], [/Chrome|CriOS/, t('Chrome')], [/Safari/, t('Safari')]])
  const sistema = procurar([[/Android/, t('Android')], [/iPhone|iPad/, t('iPhone ou iPad')], [/Windows/, t('Windows')], [/Mac OS/, t('Mac')], [/Linux/, t('Linux')]])
  if (!navegador) return t('Navegador desconhecido')
  return sistema ? t('{navegador} no {sistema}', { navegador, sistema: t(sistema) }) : navegador
}
