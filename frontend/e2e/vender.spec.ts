import { expect, test } from '@playwright/test'
import { abrirCaixa, entrar, novoProduto, stock } from './ajuda'

test('vender, cobrar com troco, tirar o recibo e devolver um produto', async ({ page }) => {
  const id = await novoProduto({ nome: 'Massa de teste', preco: 500, estoque: 10, codigo_barras: '900100' })
  await abrirCaixa()
  await entrar(page)
  await page.goto('/dashboard/vendas')

  const pesquisa = page.getByLabel('Pesquisar em todos os produtos')
  for (let i = 0; i < 3; i++) {
    await pesquisa.fill('900100')
    await pesquisa.press('Enter')
    await expect(pesquisa).toHaveValue('')
  }
  await page.getByRole('button', { name: /^Carrinho \(3\)/ }).click()
  await page.getByRole('button', { name: 'Finalizar venda' }).click()

  await page.getByRole('button', { name: /^Cobrar/ }).click()
  await page.getByLabel('Valor recebido (Kz)').fill('2000')
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click()
  await expect(page.getByText('Troco a dar:')).toContainText('500,00')
  expect(await stock(id)).toBe(7)

  const descarga = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Descarregar recibo' }).click()
  expect((await descarga).suggestedFilename()).toMatch(/^recibo-.+\.pdf$/)

  await page.getByRole('button', { name: 'Devolver produtos' }).click()
  const janela = page.getByRole('dialog', { name: 'Devolver produtos' })
  await janela.getByRole('button', { name: 'Mais um Massa de teste' }).click()
  await janela.getByLabel('Motivo').fill('pacote a mais')
  await janela.getByRole('button', { name: 'Devolver produtos' }).click()
  await expect(page.getByText('Devolução registada. Dá ao cliente:')).toContainText('500,00')
  await expect(page.getByText('Massa de teste (2x)')).toBeVisible()
  expect(await stock(id)).toBe(8)
})
