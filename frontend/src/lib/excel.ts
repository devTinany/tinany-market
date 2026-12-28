import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'

// um ficheiro .xlsx e um zip com xml la dentro; aqui so se trata da primeira folha
export type Celula = string | number | null

const principal = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const relacoes = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const pacote = 'http://schemas.openxmlformats.org/package/2006'
const tipo = 'application/vnd.openxmlformats-officedocument.spreadsheetml'

const proibidos: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
// os caracteres de controlo estragam o ficheiro
const escapar = (texto: string) => texto.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, (c) => proibidos[c])

function letra(coluna: number): string {
  return (coluna >= 26 ? letra(Math.floor(coluna / 26) - 1) : '') + String.fromCharCode(65 + (coluna % 26))
}

// a primeira linha sao os titulos
export function escreverExcel(titulos: string[], linhas: Celula[][], nome: string) {
  const celula = (valor: Celula, i: number, linha: number) => {
    if (valor === null || valor === '') return ''
    const onde = `r="${letra(i)}${linha}"${linha === 1 ? ' s="1"' : ''}`
    return typeof valor === 'number' ? `<c ${onde}><v>${valor}</v></c>` : `<c ${onde} t="inlineStr"><is><t xml:space="preserve">${escapar(valor)}</t></is></c>`
  }
  const corpo = [titulos, ...linhas].map((l, i) => `<row r="${i + 1}">${l.map((v, j) => celula(v, j, i + 1)).join('')}</row>`).join('')
  const larguras = titulos.map((titulo, i) => Math.min(45, Math.max(titulo.length, ...linhas.slice(0, 500).map((l) => String(l[i] ?? '').length)) + 3))
  const cabeca = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
  const parte = (nomeDaParte: string, mime: string) => `<Override PartName="/${nomeDaParte}" ContentType="${tipo}.${mime}+xml"/>`

  const ficheiros = {
    '[Content_Types].xml': `<Types xmlns="${pacote}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>${parte('xl/workbook.xml', 'sheet.main')}${parte('xl/worksheets/sheet1.xml', 'worksheet')}${parte('xl/styles.xml', 'styles')}</Types>`,
    '_rels/.rels': `<Relationships xmlns="${pacote}/relationships"><Relationship Id="r1" Type="${relacoes}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `<workbook xmlns="${principal}" xmlns:r="${relacoes}"><sheets><sheet name="${escapar(nome)}" sheetId="1" r:id="r1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${pacote}/relationships"><Relationship Id="r1" Type="${relacoes}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Type="${relacoes}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `<styleSheet xmlns="${principal}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`,
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${principal}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${corpo}</sheetData></worksheet>`,
  }
  const zip = zipSync(Object.fromEntries(Object.entries(ficheiros).map(([caminho, xml]) => [caminho, strToU8(cabeca + xml)])))
  return new Blob([zip as BlobPart], { type: `${tipo}.sheet` })
}

const xml = (bytes: Uint8Array | undefined) => new DOMParser().parseFromString(bytes ? strFromU8(bytes) : '<nada/>', 'text/xml')
const todos = (de: Document | Element, nome: string) => [...de.getElementsByTagNameNS('*', nome)]
// o texto pode vir partido em bocados com estilos; os "rPh" sao ajudas de leitura
const textoDe = (el: Element) => todos(el, 't').filter((p) => p.parentElement?.localName !== 'rPh').map((p) => p.textContent).join('')

function lerXlsx(bytes: Uint8Array): Celula[][] {
  // o tamanho depois de aberto tem limite, para um ficheiro estragado nao encher a memoria
  const zip = unzipSync(bytes, { filter: (f) => /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/.test(f.name) && f.originalSize < 60_000_000 })
  const folha = todos(xml(zip['xl/workbook.xml']), 'sheet')[0]
  const ligacao = folha?.getAttributeNS(relacoes, 'id')
  const alvo = todos(xml(zip['xl/_rels/workbook.xml.rels']), 'Relationship').find((r) => r.getAttribute('Id') === ligacao)?.getAttribute('Target')
  const caminho = alvo?.startsWith('/') ? alvo.slice(1) : `xl/${alvo ?? 'worksheets/sheet1.xml'}`
  if (!zip[caminho]) throw new Error('sem folha')

  const partilhados = todos(xml(zip['xl/sharedStrings.xml']), 'si').map(textoDe)
  return todos(xml(zip[caminho]), 'row').map((linha) => {
    const valores: Celula[] = []
    for (const c of todos(linha, 'c')) {
      const letras = /^[A-Z]+/.exec(c.getAttribute('r') ?? '')?.[0]
      const coluna = letras ? [...letras].reduce((acc, l) => acc * 26 + l.charCodeAt(0) - 64, 0) - 1 : valores.length
      if (coluna > 100) continue
      const valor = todos(c, 'v')[0]?.textContent ?? ''
      const especie = c.getAttribute('t')
      if (especie === 's') valores[coluna] = partilhados[Number(valor)] ?? null
      else if (especie === 'inlineStr') valores[coluna] = textoDe(c)
      else if (especie === 'str') valores[coluna] = valor
      else valores[coluna] = valor === '' || especie === 'e' ? null : Number(valor)
    }
    return Array.from(valores, (v) => v ?? null)
  })
}

function lerCsv(bytes: Uint8Array): Celula[][] {
  let texto: string
  try {
    texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    // o excel em windows costuma gravar assim
    texto = new TextDecoder('windows-1252').decode(bytes)
  }
  const primeira = texto.split(/\r?\n/, 1)[0]
  const separador = [';', '\t', ','].sort((a, b) => primeira.split(b).length - primeira.split(a).length)[0]
  const linhas: string[][] = [['']]
  let entreAspas = false
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i]
    const linha = linhas[linhas.length - 1]
    if (entreAspas) {
      if (c !== '"') linha[linha.length - 1] += c
      else if (texto[i + 1] === '"') { linha[linha.length - 1] += '"'; i++ } else entreAspas = false
    } else if (c === '"') entreAspas = true
    else if (c === separador) linha.push('')
    else if (c === '\n') linhas.push([''])
    else if (c !== '\r') linha[linha.length - 1] += c
  }
  return linhas
}

export async function lerFolha(ficheiro: File) {
  const bytes = new Uint8Array(await ficheiro.arrayBuffer())
  // todos os zip comecam por "PK"
  return bytes[0] === 0x50 && bytes[1] === 0x4b ? lerXlsx(bytes) : lerCsv(bytes)
}

export function descarregar(conteudo: Blob, nome: string) {
  const url = URL.createObjectURL(conteudo)
  const ligacao = document.createElement('a')
  ligacao.href = url
  ligacao.download = nome
  ligacao.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
