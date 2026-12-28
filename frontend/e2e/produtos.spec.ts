import { expect, test } from '@playwright/test'
import { entrar, stock } from './ajuda'

const daqui = (dias: number) => new Date(Date.now() + dias * 86400000).toLocaleDateString('sv')

test('produto com validade aparece nos alertas', async ({ page }) => {
  await entrar(page)
  await page.goto('/dashboard/produtos')
  await page.getByRole('button', { name: 'Novo produto' }).click()
  const janela = page.getByRole('dialog', { name: 'Novo produto' })
  await janela.getByLabel('Nome').fill('Iogurte de teste')
  await janela.getByLabel('Preço de venda (Kz)').fill('300')
  await janela.getByLabel('Stock inicial').fill('12')
  await janela.getByLabel('Validade (opcional)').fill(daqui(3))
  await janela.getByRole('button', { name: 'Guardar' }).click()
  await expect(janela).toBeHidden()

  await page.goto('/dashboard/notificacoes?ver=Alertas')
  const aviso = page.getByRole('listitem').filter({ hasText: 'Iogurte de teste' })
  await expect(aviso).toContainText('Faltam 3 dias')
  await expect(aviso).toContainText('12 unidades')
})

test('exportar para excel, mudar o ficheiro e importar', async ({ page }) => {
  await entrar(page)
  await page.goto('/dashboard/produtos')
  const descarga = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar para Excel' }).click()
  const exportado = await (await descarga).path()

  // o ficheiro que saiu tambem entra, sem mudar nada
  await page.getByRole('button', { name: 'Importar do Excel' }).click()
  const janela = page.getByRole('dialog', { name: 'Importar produtos' })
  await janela.locator('input[type=file]').setInputFiles({ name: 'produtos.xlsx', mimeType: 'application/octet-stream', buffer: await (await import('node:fs/promises')).readFile(exportado) })
  await expect(janela.getByText('Não há nada para mudar.')).toBeVisible()

  const folha = 'Nome;Código de barras;Preço de venda;Stock;Categoria\nArroz 1kg;1001;"1.650,50";999;Mercearia\nCafé de teste;900300;2500;8;Cafés\nSem preço;900301;;1;\n'
  await janela.locator('input[type=file]').setInputFiles({ name: 'lista.csv', mimeType: 'text/csv', buffer: Buffer.from(folha) })
  await expect(janela.getByText('Linha 4')).toBeVisible()
  const antes = await stock(1)
  await janela.getByRole('button', { name: 'Importar 2 produtos' }).click()
  await expect(janela.getByText('Importação terminada.')).toBeVisible()
  expect(await stock(1)).toBe(antes)

  await janela.getByRole('button', { name: 'Fechar' }).click()
  await page.getByRole('searchbox', { name: 'Pesquisar' }).fill('Café de teste')
  await expect(page.getByRole('row', { name: /Café de teste/ })).toContainText('Cafés')
  await page.getByRole('searchbox', { name: 'Pesquisar' }).fill('1001')
  await expect(page.getByRole('row', { name: /Arroz 1kg/ })).toContainText(/1.650,50/)
})
