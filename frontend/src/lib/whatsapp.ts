import { t } from './idioma'

export const saudacao = (nome: string) => (nome.trim() ? t('Olá {nome},', { nome: nome.trim() }) : t('Olá,')) + ' '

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

// abre a conversa no whatsapp; devolve o link do whatsapp web, para quando a aplicacao nao responde
export function abrirWhatsApp(telefone: string, texto = '') {
  const site = linkWhatsApp(telefone, texto)
  if (!site) return null
  if (noTelemovel()) {
    window.location.href = site
    return null
  }
  const { pathname, searchParams } = new URL(site)
  const pedido = `send?phone=${pathname.slice(1)}${texto ? `&text=${encodeURIComponent(searchParams.get('text') ?? '')}` : ''}`
  const web = `https://web.whatsapp.com/${pedido}`
  if (usaAplicacao()) window.location.href = `whatsapp://${pedido}`
  else window.open(web, '_blank', 'noopener')
  return web
}
