// poe o nome do cliente na mensagem; sem nome tira tambem o espaco antes
export const comNome = (texto: string, nome = '') => texto.trim().replace(/ ?\{nome\}/g, (m) => (nome ? m.replace('{nome}', nome) : ''))

// numeros de Angola sem indicativo ficam com 244
export function linkWhatsApp(telefone: string | null, texto = '') {
  let numero = (telefone ?? '').replace(/\D/g, '').replace(/^00/, '')
  if (numero.length === 9) numero = `244${numero}`
  if (numero.length < 10 || numero.length > 15) return null
  return `https://wa.me/${numero}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
}

// no telemovel o wa.me ja abre a aplicacao
export const noTelemovel = () => /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)

// cada computador guarda se tem a aplicacao do whatsapp
export const usaAplicacao = () => !noTelemovel() && localStorage.getItem('whatsapp') !== 'web'
export const guardarAplicacao = (usa: boolean) => localStorage.setItem('whatsapp', usa ? 'aplicacao' : 'web')

// do endereco do site para o da aplicacao do computador
export function linkAplicacao(link: string) {
  const { pathname, searchParams } = new URL(link)
  const texto = searchParams.get('text')
  return `whatsapp://send?phone=${pathname.slice(1)}${texto ? `&text=${encodeURIComponent(texto)}` : ''}`
}
