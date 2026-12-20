// "Chrome no Windows" a partir do que o navegador envia
export function nomeNavegador(texto: string | null) {
  const t = texto ?? ''
  const procurar = (lista: [RegExp, string][]) => lista.find(([regra]) => regra.test(t))?.[1]
  const navegador = procurar([[/Edg/, 'Edge'], [/OPR|Opera/, 'Opera'], [/Firefox/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']])
  const sistema = procurar([[/Android/, 'Android'], [/iPhone|iPad/, 'iPhone ou iPad'], [/Windows/, 'Windows'], [/Mac OS/, 'Mac'], [/Linux/, 'Linux']])
  if (!navegador) return 'Navegador desconhecido'
  return sistema ? `${navegador} no ${sistema}` : navegador
}
