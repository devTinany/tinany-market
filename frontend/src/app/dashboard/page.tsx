'use client'

import { useEffect, useState } from 'react'
import { DollarSign, Package, ShoppingCart, TrendingUp, Users } from 'lucide-react'
import Indicador from '@/components/relatorios/Indicador'
import ResumoVendas, { notaLucro } from '@/components/relatorios/ResumoVendas'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Separadores from '@/components/ui/Separadores'
import Tabela from '@/components/ui/Tabela'
import { formatarKz } from '@/lib/formatos'
import { mensagemErro } from '@/services/api'
import { buscarDashboard } from '@/services/dashboard'
import type { DadosDashboard, Periodo } from '@/types'

const periodos = ['Ontem', 'Hoje', 'Semana', 'Mês', 'Ano'] as const

const comparacoes: Record<Periodo, string> = {
  Ontem: 'face ao dia anterior',
  Hoje: 'face a ontem à mesma hora',
  Semana: 'face à mesma altura da semana passada',
  Mês: 'face à mesma altura do mês passado',
  Ano: 'face à mesma altura do ano passado',
}

function notaStock({ baixo, esgotados }: DadosDashboard['stock']) {
  if (baixo + esgotados === 0) return 'Stock em ordem'
  return `${baixo} com stock baixo, ${esgotados} ${esgotados === 1 ? 'esgotado' : 'esgotados'}`
}

export default function DashboardPage() {
  const [periodo, setPeriodo] = useState<Periodo>('Hoje')
  const [resposta, setResposta] = useState<{ periodo: Periodo; dados: DadosDashboard | null; erro: string } | null>(null)

  useEffect(() => {
    let ativo = true
    buscarDashboard(periodo)
      .then((dados) => ativo && setResposta({ periodo, dados, erro: '' }))
      .catch((e) => ativo && setResposta({ periodo, dados: null, erro: mensagemErro(e, 'Não foi possível carregar o dashboard.') }))
    return () => { ativo = false }
  }, [periodo])

  const atual = resposta?.periodo === periodo ? resposta : null
  const dados = atual?.dados
  const comparacao = comparacoes[periodo]

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-600">{dados?.so_minhas ? 'As tuas vendas' : 'Visão geral da loja'}</p>
        </div>
        <Separadores itens={periodos} ativo={periodo} onMudar={setPeriodo} />
      </div>

      {!atual && <Carregando />}
      <Alerta>{atual?.erro}</Alerta>

      {dados && (
        <>
          <div className={`grid gap-4 sm:grid-cols-2 ${dados.totais.lucro === undefined ? 'xl:grid-cols-4' : 'lg:grid-cols-3 xl:grid-cols-5'}`}>
            <Indicador titulo="Receita" valor={formatarKz(dados.totais.receita)} icone={DollarSign} variacao={dados.variacao.receita} comparacao={comparacao} />
            {dados.totais.lucro !== undefined && (
              <Indicador titulo="Lucro" valor={dados.totais.lucro === null ? '-' : formatarKz(dados.totais.lucro)} icone={TrendingUp} nota={notaLucro(dados.totais)} />
            )}
            <Indicador titulo="Vendas pagas" valor={dados.totais.vendas} icone={ShoppingCart} variacao={dados.variacao.vendas} comparacao={comparacao} />
            <Indicador titulo="Clientes novos" valor={dados.clientes_novos} icone={Users} variacao={dados.variacao.clientes} comparacao={comparacao} />
            <Indicador titulo="Produtos" valor={dados.stock.produtos} icone={Package} nota={notaStock(dados.stock)} />
          </div>

          <ResumoVendas grafico={dados.grafico} pagamentos={dados.pagamentos} />

          <div className="grid items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
            {dados.funcionarios && (
              <Cartao>
                <h2 className="mb-4 font-bold text-gray-900">Melhores funcionários</h2>
                <Tabela
                  linhas={dados.funcionarios}
                  chave={(f) => f.id}
                  vazio="Sem vendas neste período"
                  colunas={[
                    { titulo: 'Funcionário', mostrar: (f) => <><span className="font-semibold">{f.nome}</span><span className="block text-xs text-gray-600 capitalize">{f.nivel}</span></> },
                    { titulo: 'Vendas', direita: true, mostrar: (f) => f.vendas },
                    { titulo: 'Receita', direita: true, mostrar: (f) => <span className="whitespace-nowrap">{formatarKz(f.total)}</span> },
                  ]}
                />
              </Cartao>
            )}
            <Cartao>
              <h2 className="mb-4 font-bold text-gray-900">Produtos mais vendidos</h2>
              <Tabela
                linhas={dados.produtos}
                chave={(p) => p.id}
                vazio="Sem vendas neste período"
                colunas={[
                  { titulo: 'Produto', mostrar: (p) => <><span className="font-semibold">{p.nome}</span><span className="block text-xs text-gray-600">{p.categoria ?? 'Sem categoria'}</span></> },
                  { titulo: 'Qtd.', direita: true, mostrar: (p) => p.quantidade },
                  { titulo: 'Valor', direita: true, mostrar: (p) => <span className="whitespace-nowrap">{formatarKz(p.total)}</span> },
                ]}
              />
            </Cartao>
          </div>
        </>
      )}
    </div>
  )
}
