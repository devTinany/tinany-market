// guarda a pagina de vender no aparelho, para abrir mesmo sem internet
// so mexe nas paginas e nos ficheiros do site; os pedidos a api passam ao lado
const CAIXA = 'tinany-1'
const PAGINAS = ['/dashboard/vendas', '/dashboard/vendas/faturas', '/dashboard/vendas/caixa', '/dashboard']
const AVISO = '/sem-internet.html'
const MAXIMO = 400

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(caches.open(CAIXA).then((caixa) => caixa.add(AVISO)))
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const nome of await caches.keys()) if (nome !== CAIXA) await caches.delete(nome)
    await self.clients.claim()
  })())
})

const semPergunta = (endereco) => new URL(endereco).pathname
const serve = (resposta) => resposta.ok && !resposta.redirected && resposta.type === 'basic'

// guarda as paginas e tudo o que elas carregam
async function guardarPaginas() {
  const caixa = await caches.open(CAIXA)
  const ficheiros = new Set()
  for (const pagina of PAGINAS) {
    const resposta = await fetch(pagina)
    if (!serve(resposta)) continue
    await caixa.put(pagina, resposta.clone())
    for (const [ficheiro] of (await resposta.text()).matchAll(/\/_next\/static\/[\w./~%()[\]-]+?\.(?:js|css|woff2)/g)) ficheiros.add(ficheiro)
  }
  for (const ficheiro of ficheiros) {
    if (!await caixa.match(ficheiro)) await caixa.add(ficheiro).catch(() => {})
  }
  // os mais velhos sao de versoes antigas do site
  const guardados = (await caixa.keys()).filter((p) => semPergunta(p.url).startsWith('/_next/') && !ficheiros.has(semPergunta(p.url)))
  for (const velho of guardados.slice(0, Math.max(0, guardados.length - MAXIMO))) await caixa.delete(velho)
}

self.addEventListener('message', (e) => {
  if (e.data === 'guardar') e.waitUntil(guardarPaginas().catch(() => {}))
})

async function abrirPagina(pedido) {
  try {
    return await fetch(pedido)
  } catch {
    // o servidor manda "vary", por isso compara-se so o endereco
    return await caches.match(semPergunta(pedido.url), { ignoreVary: true }) ?? await caches.match(AVISO)
  }
}

async function abrirFicheiro(pedido) {
  const guardado = await caches.match(pedido, { ignoreVary: true })
  if (guardado) return guardado
  const resposta = await fetch(pedido)
  if (serve(resposta)) {
    const copia = resposta.clone()
    caches.open(CAIXA).then((caixa) => caixa.put(pedido, copia)).catch(() => {})
  }
  return resposta
}

self.addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request
  const endereco = new URL(url)
  if (method !== 'GET' || endereco.origin !== self.location.origin) return
  if (mode === 'navigate') e.respondWith(abrirPagina(e.request))
  else if (endereco.pathname.startsWith('/_next/static/')) e.respondWith(abrirFicheiro(e.request))
})
