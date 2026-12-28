import { expect, test } from '@playwright/test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { entrar } from './ajuda'

const CODIGO = '5601234567892'
const video = path.join(os.tmpdir(), 'tinany-codigo.y4m')

// um video parado com um codigo de barras, para a camara falsa do navegador
function criarVideo() {
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
  const G = L.map((c) => [...c].reverse().map((b) => (b === '0' ? '1' : '0')).join(''))
  const R = L.map((c) => [...c].map((b) => (b === '0' ? '1' : '0')).join(''))
  const ordem = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][Number(CODIGO[0])]
  const n = [...CODIGO].map(Number)
  const barras = '101' + n.slice(1, 7).map((d, i) => (ordem[i] === 'L' ? L : G)[d]).join('') + '01010' + n.slice(7).map((d) => R[d]).join('') + '101'

  const [largura, altura, passo] = [640, 480, 4]
  const inicio = (largura - barras.length * passo) / 2
  const y = Buffer.alloc(largura * altura, 235)
  for (let linha = 120; linha < 360; linha++) {
    for (let i = 0; i < barras.length; i++) if (barras[i] === '1') y.fill(16, linha * largura + inicio + i * passo, linha * largura + inicio + (i + 1) * passo)
  }
  const cor = Buffer.alloc(largura * altura / 2, 128)
  const imagem = Buffer.concat([Buffer.from('FRAME\n'), y, cor])
  fs.writeFileSync(video, Buffer.concat([Buffer.from(`YUV4MPEG2 W${largura} H${altura} F10:1 Ip A1:1 C420mpeg2\n`), ...Array(5).fill(imagem)]))
}

criarVideo()
test.use({ permissions: ['camera'], launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${video}`] } })

test('ler o codigo com a camara ao criar um produto, e vende-lo', async ({ page }) => {
  await entrar(page)
  await page.goto('/dashboard/produtos')
  await page.getByRole('button', { name: 'Novo produto' }).click()
  const janela = page.getByRole('dialog', { name: 'Novo produto' })
  await janela.getByLabel('Nome').fill('Sumo de teste')
  await janela.getByLabel('Preço de venda (Kz)').fill('450')
  await janela.getByLabel('Stock inicial').fill('5')
  await janela.getByRole('button', { name: 'Ler código com a câmara' }).click()
  await expect(janela.getByLabel('Código de barras (opcional)')).toHaveValue(CODIGO, { timeout: 15_000 })
  // fechou a camara mas nao o formulario que estava por tras
  await janela.getByRole('button', { name: 'Guardar', exact: true }).click()
  await expect(janela).toBeHidden()

  await page.goto('/dashboard/vendas')
  await page.getByRole('button', { name: 'Ler código com a câmara' }).click()
  await expect(page.getByText('Sumo de teste no carrinho.')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('button', { name: /Ver carrinho \(1\)/ })).toBeVisible()
})
