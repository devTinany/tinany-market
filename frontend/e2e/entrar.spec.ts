import { expect, test } from '@playwright/test'
import { SENHA } from './ajuda'

test('senha errada nao entra, senha certa entra', async ({ page }) => {
  await page.goto('/')
  await page.locator('input[type=email]:visible').fill('admin@teste.ao')
  await page.locator('input[type=password]:visible').fill('errada')
  await page.locator('button[type=submit]:visible').click()
  await expect(page.getByRole('alert').filter({ hasText: /\S/ }).first()).toBeVisible()
  await expect(page).toHaveURL('/')

  await page.locator('input[type=password]:visible').fill(SENHA)
  await page.locator('button[type=submit]:visible').click()
  await expect(page).toHaveURL(/\/dashboard$/)
})

test('sem sessao volta para a entrada', async ({ page }) => {
  await page.goto('/dashboard/produtos')
  await expect(page).toHaveURL('/')
})
