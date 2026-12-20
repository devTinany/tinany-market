'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import Cartao from '@/components/ui/Cartao'
import Separadores from '@/components/ui/Separadores'
import Tabela, { type Coluna } from '@/components/ui/Tabela'
import { formatarKz } from '@/lib/formatos'
import type { PontoGrafico, RelatorioVendas, TotalPessoa } from '@/types'

const vistas = ['Por data', 'Produtos', 'Categorias', 'Funcionários', 'Clientes'] as const

const kz = (valor: number) => <span className="whitespace-nowrap">{formatarKz(valor)}</span>
const negrito = (texto: string) => <span className="font-semibold whitespace-nowrap">{texto}</span>
const vazio = 'Sem vendas neste período'

export default function TabelasVendas({ dados }: { dados: RelatorioVendas }) {
  const [vista, setVista] = useState<(typeof vistas)[number]>('Por data')

  const porData: Coluna<PontoGrafico>[] = [
    { titulo: dados.agrupar === 'dia' ? 'Dia' : 'Mês', mostrar: (p) => negrito(p.rotulo) },
    { titulo: 'Vendas', direita: true, mostrar: (p) => p.vendas },
    { titulo: 'Receita', direita: true, mostrar: (p) => kz(p.receita ?? 0) },
  ]
  if (dados.grafico[0]?.lucro !== undefined) {
    porData.push({ titulo: 'Lucro', direita: true, mostrar: (p) => (p.lucro == null ? '-' : kz(p.lucro)) })
  }

  const pessoas = (titulo: string, nome: (p: TotalPessoa) => ReactNode): Coluna<TotalPessoa>[] => [
    { titulo, mostrar: nome },
    { titulo: 'Vendas', direita: true, mostrar: (p) => p.vendas },
    { titulo: 'Total', direita: true, mostrar: (p) => kz(p.total) },
  ]

  return (
    <Cartao className="space-y-4">
      <Separadores itens={vistas} ativo={vista} onMudar={setVista} />
      {vista === 'Por data' && <Tabela linhas={dados.grafico.filter((p) => p.vendas > 0)} chave={(p) => p.rotulo} vazio={vazio} colunas={porData} />}
      {vista === 'Produtos' && (
        <Tabela
          linhas={dados.produtos}
          chave={(p) => p.id}
          vazio={vazio}
          colunas={[
            { titulo: 'Produto', mostrar: (p) => negrito(p.nome) },
            { titulo: 'Categoria', mostrar: (p) => p.categoria ?? 'Sem categoria' },
            { titulo: 'Quantidade', direita: true, mostrar: (p) => p.quantidade },
            { titulo: 'Valor', direita: true, mostrar: (p) => kz(p.total) },
          ]}
        />
      )}
      {vista === 'Categorias' && (
        <Tabela
          linhas={dados.categorias}
          chave={(c) => c.nome}
          vazio={vazio}
          colunas={[
            { titulo: 'Categoria', mostrar: (c) => negrito(c.nome) },
            { titulo: 'Quantidade', direita: true, mostrar: (c) => c.quantidade },
            { titulo: 'Valor', direita: true, mostrar: (c) => kz(c.total) },
          ]}
        />
      )}
      {vista === 'Funcionários' && <Tabela linhas={dados.funcionarios} chave={(f) => f.id} vazio={vazio} colunas={pessoas('Funcionário', (f) => negrito(f.nome))} />}
      {vista === 'Clientes' && (
        <Tabela
          linhas={dados.clientes}
          chave={(c) => c.id}
          vazio="Sem vendas com cliente neste período"
          colunas={pessoas('Cliente', (c) => <Link href={`/dashboard/clientes/${c.id}`} className="font-semibold hover:underline">{c.nome}</Link>)}
        />
      )}
    </Cartao>
  )
}
