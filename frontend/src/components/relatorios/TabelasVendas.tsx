'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import Cartao from '@/components/ui/Cartao'
import Separadores from '@/components/ui/Separadores'
import Tabela, { type Coluna } from '@/components/ui/Tabela'
import { formatarKz } from '@/lib/formatos'
import { contar, t, traduzirRotulo } from '@/lib/idioma'
import type { PontoGrafico, RelatorioVendas, TotalPessoa } from '@/types'

const vistas = ['Por data', 'Produtos', 'Categorias', 'Funcionários', 'Clientes', 'IVA'] as const

const kz = (valor: number) => <span className="whitespace-nowrap">{formatarKz(valor)}</span>
const negrito = (texto: string) => <span className="font-semibold whitespace-nowrap">{texto}</span>

export default function TabelasVendas({ dados }: { dados: RelatorioVendas }) {
  const [vista, setVista] = useState<(typeof vistas)[number]>('Por data')
  const vazio = t('Sem vendas neste período')

  const porData: Coluna<PontoGrafico>[] = [
    { titulo: dados.agrupar === 'dia' ? t('Dia') : t('Mês'), mostrar: (p) => negrito(traduzirRotulo(p.rotulo)) },
    { titulo: t('Vendas'), direita: true, mostrar: (p) => p.vendas },
    { titulo: t('Receita'), direita: true, mostrar: (p) => kz(p.receita ?? 0) },
  ]
  if (dados.grafico[0]?.lucro !== undefined) {
    porData.push({ titulo: t('Lucro'), direita: true, mostrar: (p) => (p.lucro == null ? '-' : kz(p.lucro)) })
  }

  const pessoas = (titulo: string, nome: (p: TotalPessoa) => ReactNode): Coluna<TotalPessoa>[] => [
    { titulo, mostrar: nome },
    { titulo: t('Vendas'), direita: true, mostrar: (p) => p.vendas },
    { titulo: t('Total'), direita: true, mostrar: (p) => kz(p.total) },
  ]

  return (
    <Cartao className="space-y-4">
      <Separadores itens={dados.iva.length > 0 ? vistas : vistas.filter((v) => v !== 'IVA')} ativo={vista} onMudar={setVista} />
      {vista === 'Por data' && <Tabela linhas={dados.grafico.filter((p) => p.vendas > 0)} chave={(p) => p.rotulo} vazio={vazio}
        movel={(p) => ({
          titulo: traduzirRotulo(p.rotulo),
          nota: contar(p.vendas, '{n} venda', '{n} vendas'),
          valor: formatarKz(p.receita ?? 0),
          porBaixo: p.lucro != null && t('Lucro: {valor}', { valor: formatarKz(p.lucro) }),
        })}
        colunas={porData} />}
      {vista === 'Produtos' && (
        <Tabela
          linhas={dados.produtos}
          chave={(p) => p.id}
          vazio={vazio}
          movel={(p) => ({ titulo: p.nome, nota: p.categoria ?? t('Sem categoria'), valor: formatarKz(p.total), porBaixo: contar(p.quantidade, '{n} vendido', '{n} vendidos') })}
          colunas={[
            { titulo: t('Produto'), mostrar: (p) => negrito(p.nome) },
            { titulo: t('Categoria'), mostrar: (p) => p.categoria ?? t('Sem categoria') },
            { titulo: t('Quantidade'), direita: true, mostrar: (p) => p.quantidade },
            { titulo: t('Valor'), direita: true, mostrar: (p) => kz(p.total) },
          ]}
        />
      )}
      {vista === 'Categorias' && (
        <Tabela
          linhas={dados.categorias}
          chave={(c) => c.nome}
          vazio={vazio}
          movel={(c) => ({ titulo: c.nome, nota: contar(c.quantidade, '{n} vendido', '{n} vendidos'), valor: formatarKz(c.total) })}
          colunas={[
            { titulo: t('Categoria'), mostrar: (c) => negrito(c.nome) },
            { titulo: t('Quantidade'), direita: true, mostrar: (c) => c.quantidade },
            { titulo: t('Valor'), direita: true, mostrar: (c) => kz(c.total) },
          ]}
        />
      )}
      {vista === 'Funcionários' && <Tabela linhas={dados.funcionarios} chave={(f) => f.id} vazio={vazio} movel={(f) => ({ titulo: f.nome, nota: contar(f.vendas, '{n} venda', '{n} vendas'), valor: formatarKz(f.total) })} colunas={pessoas(t('Funcionário'), (f) => negrito(f.nome))} />}
      {vista === 'IVA' && (
        <Tabela
          linhas={dados.iva}
          chave={(i) => i.taxa}
          vazio={vazio}
          movel={(i) => ({ titulo: t('IVA {n}%', { n: i.taxa }), nota: t('Sem IVA: {valor}', { valor: formatarKz(i.base) }), extra: t('Total: {valor}', { valor: formatarKz(i.base + i.iva) }), valor: formatarKz(i.iva) })}
          colunas={[
            { titulo: t('Taxa'), mostrar: (i) => negrito(`${i.taxa}%`) },
            { titulo: t('Valor sem IVA'), direita: true, mostrar: (i) => kz(i.base) },
            { titulo: t('IVA'), direita: true, mostrar: (i) => kz(i.iva) },
            { titulo: t('Total'), direita: true, mostrar: (i) => kz(i.base + i.iva) },
          ]}
        />
      )}
      {vista === 'Clientes' && (
        <Tabela
          linhas={dados.clientes}
          chave={(c) => c.id}
          vazio={t('Sem vendas com cliente neste período')}
          movel={(c) => ({ titulo: c.nome, nota: contar(c.vendas, '{n} venda', '{n} vendas'), valor: formatarKz(c.total), href: `/dashboard/clientes/${c.id}` })}
          colunas={pessoas(t('Cliente'), (c) => <Link href={`/dashboard/clientes/${c.id}`} className="font-semibold hover:underline">{c.nome}</Link>)}
        />
      )}
    </Cartao>
  )
}
