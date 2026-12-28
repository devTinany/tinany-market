import type { LinhaProduto, Produto } from '@/types'
import type { Celula } from './excel'
import { t } from './idioma'

// as colunas do ficheiro de produtos; os nomes servem em qualquer dos idiomas
type Campo = keyof LinhaProduto
const colunas: { campo: Campo; titulo: string; nomes: string[] }[] = [
  { campo: 'nome', titulo: 'Nome', nomes: ['nome', 'produto', 'name', 'product', 'nom', 'produit'] },
  { campo: 'codigo_barras', titulo: 'Código de barras', nomes: ['codigo de barras', 'codigo', 'barcode', 'code-barres', 'code barres', 'ean'] },
  { campo: 'preco', titulo: 'Preço de venda', nomes: ['preco de venda', 'preco', 'selling price', 'sale price', 'price', 'prix de vente', 'prix'] },
  { campo: 'preco_custo', titulo: 'Preço de custo', nomes: ['preco de custo', 'custo', 'cost price', 'cost', 'prix de revient', "prix d'achat", 'cout'] },
  { campo: 'iva', titulo: 'IVA', nomes: ['iva', 'vat', 'tva'] },
  { campo: 'estoque', titulo: 'Stock', nomes: ['stock', 'estoque', 'quantidade', 'quantity', 'quantite'] },
  { campo: 'estoque_minimo', titulo: 'Stock mínimo', nomes: ['stock minimo', 'estoque minimo', 'minimum stock', 'stock minimum'] },
  { campo: 'categoria', titulo: 'Categoria', nomes: ['categoria', 'category', 'categorie'] },
  { campo: 'fornecedor', titulo: 'Fornecedor', nomes: ['fornecedor', 'supplier', 'fournisseur'] },
]
const textos: Campo[] = ['nome', 'codigo_barras', 'categoria', 'fornecedor']

const simples = (valor: Celula) => String(valor ?? '').normalize('NFD').replace(/\p{M}/gu, '').replace(/\(.*\)|[*:]/g, '').trim().toLowerCase()

export const titulos = (comCusto: boolean) => colunas.filter((c) => comCusto || c.campo !== 'preco_custo').map((c) => t(c.titulo))

export function linhasDosProdutos(produtos: Produto[], comCusto: boolean): Celula[][] {
  const numero = (v: string | number | null | undefined) => (v === null || v === undefined ? null : Number(v))
  return produtos.map((p) => [
    p.nome, p.codigo_barras, Number(p.preco), ...(comCusto ? [numero(p.preco_custo)] : []), p.iva, p.estoque, p.estoque_minimo, p.categoria_nome, p.fornecedor_nome,
  ])
}

// aceita 1500, "1 500,50", "1.500,50", "Kz 1500" e "14%"
function lerNumero(valor: Celula) {
  if (typeof valor === 'number') return valor
  let texto = String(valor).replace(/kz|aoa|%|\s/gi, '')
  if (/,\d{1,2}$/.test(texto) || (texto.includes('.') && texto.lastIndexOf(',') > texto.lastIndexOf('.'))) texto = texto.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(\.\d{3})+$/.test(texto)) texto = texto.replace(/\./g, '')
  else texto = texto.replace(/,/g, '')
  return texto === '' ? NaN : Number(texto)
}

export interface LinhaLida {
  // o numero da linha como aparece no excel
  linha: number
  dados: LinhaProduto
}

// null quando nao encontra as colunas do nome e do preco
export function lerProdutos(folha: Celula[][]): LinhaLida[] | null {
  const cabeca = folha.findIndex((l) => l.some((v) => colunas[0].nomes.includes(simples(v))) && l.some((v) => colunas[2].nomes.includes(simples(v))))
  if (cabeca < 0) return null
  // o nome mais certo primeiro: "preco de venda" ganha a "preco"
  const onde = new Map(colunas.map(({ campo, nomes }) => {
    const nome = nomes.find((n) => folha[cabeca].some((v) => simples(v) === n))
    return [campo, nome === undefined ? -1 : folha[cabeca].findIndex((v) => simples(v) === nome)]
  }))

  return folha.slice(cabeca + 1).flatMap((celulas, i) => {
    const dados: Record<string, Celula> = {}
    for (const { campo } of colunas) {
      const valor = celulas[onde.get(campo) ?? -1]
      if (valor === undefined || valor === null || String(valor).trim() === '') continue
      // um numero errado segue como NaN (null no pedido), e o servidor diz qual e o campo
      dados[campo] = textos.includes(campo) ? String(valor).trim() : lerNumero(valor)
    }
    return Object.keys(dados).length === 0 ? [] : [{ linha: cabeca + i + 2, dados: dados as unknown as LinhaProduto }]
  })
}
