// poe o nome do cliente na mensagem; sem nome tira tambem o espaco antes
export const comNome = (texto: string, nome = '') => texto.trim().replace(/ ?\{nome\}/g, (m) => (nome ? m.replace('{nome}', nome) : ''))

// numeros de Angola sem indicativo ficam com 244
export function linkWhatsApp(telefone: string | null, texto = '') {
  let numero = (telefone ?? '').replace(/\D/g, '').replace(/^00/, '')
  if (numero.length === 9) numero = `244${numero}`
  if (numero.length < 10 || numero.length > 15) return null
  return `https://wa.me/${numero}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
}
