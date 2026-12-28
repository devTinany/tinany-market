import { defineConfig, devices } from '@playwright/test'

// testes do site num navegador a serio, com uma api e uma base de dados so para eles
// antes: NEXT_PUBLIC_API_URL=http://localhost:3100 npm run build
export default defineConfig({
  testDir: './e2e',
  // partilham a mesma loja, por isso vao um de cada vez
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  timeout: 40_000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:3101',
    locale: 'pt-PT',
    trace: 'retain-on-failure',
    // no computador usa o edge que ja vem no windows
    channel: process.env.CI || process.platform !== 'win32' ? undefined : 'msedge',
  },
  projects: [
    { name: 'computador', use: { viewport: { width: 1366, height: 800 } }, testIgnore: /telemovel/ },
    { name: 'telemovel', use: { ...devices['Pixel 7'], channel: process.env.CI || process.platform !== 'win32' ? undefined : 'msedge' }, testMatch: /telemovel/ },
  ],
  webServer: [
    { command: 'node testes/servidor-e2e.js', cwd: '../backend', url: 'http://127.0.0.1:3100/docs/openapi.json', reuseExistingServer: false, timeout: 60_000 },
    { command: 'npx next start -p 3101', url: 'http://localhost:3101', reuseExistingServer: false, timeout: 60_000 },
  ],
})
