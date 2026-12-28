import { expect, test } from '@playwright/test'
import { abrirCaixa, daApi, entrar, novoProduto, stock } from './ajuda'

test('vender sem internet e enviar a venda quando ela volta', async ({ page, context }) => {
  const id = await novoProduto({ nome: 'Bolacha de teste', preco: 700, estoque: 10, codigo_barras: '900200' })
  await abrirCaixa('caixa@teste.ao')
  await entrar(page, 'caixa@teste.ao')
  await page.goto('/dashboard/vendas')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('loja_guardada')?.includes('Bolacha de teste'))).toBe(true)
  // a pagina tambem fica guardada
  await expect.poll(() => page.evaluate(async () => Boolean(await caches.match('/dashboard/vendas', { ignoreVary: true }) && navigator.serviceWorker.controller)), { timeout: 20_000 }).toBe(true)
  await expect.poll(() => page.evaluate(async () => (await (await caches.open('tinany-1')).keys()).length), { timeout: 20_000 }).toBeGreaterThan(20)

  const pesquisa = page.getByLabel('Pesquisar em todos os produtos')
  await pesquisa.fill('900200')
  await pesquisa.press('Enter')
  await expect(page.getByRole('button', { name: /^Carrinho \(1\)/ })).toBeVisible()

  await context.setOffline(true)
  await pesquisa.fill('900200')
  await pesquisa.press('Enter')
  await expect(page.getByText('Sem internet.')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Carrinho \(2\)/ })).toBeVisible()

  // a pagina abre outra vez mesmo sem internet, com o carrinho
  await page.reload()
  await expect(page.getByText('Sem internet.')).toBeVisible()
  await page.getByRole('button', { name: /^Carrinho \(2\)/ }).click()
  await page.getByRole('button', { name: 'Finalizar venda' }).click()
  await page.getByLabel('Valor recebido (Kz)').fill('2000')
  await page.getByRole('button', { name: 'Confirmar pagamento' }).click()
  const paga = page.getByRole('dialog', { name: 'Venda paga' })
  await expect(paga.getByText('Troco a dar:')).toContainText('600,00')
  await paga.getByRole('button', { name: 'Nova venda' }).click()
  await expect(page.getByText('1 venda por enviar.')).toBeVisible()
  expect(await stock(id)).toBe(10)

  await context.setOffline(false)
  await expect(page.getByText('Sem internet.')).toBeHidden({ timeout: 15_000 })
  await expect(page.getByText('1 venda por enviar.')).toBeHidden()
  expect(await stock(id)).toBe(8)

  const api = await daApi('caixa@teste.ao')
  const { vendas } = await (await api.get('/vendas?limite=1')).json()
  expect(vendas[0]).toMatchObject({ total: '1400.00', status: 'paga' })
  // o carrinho do servidor tambem ficou vazio
  await expect.poll(async () => (await (await api.get('/carrinho')).json()).itens.length).toBe(0)
  await api.dispose()
})
