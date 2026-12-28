'use client'

import { useEffect, useState } from 'react'
import { DollarSign, Package, ShoppingCart, TrendingUp, Users } from 'lucide-react'
import AcabaEmBreve from '@/components/dashboard/AcabaEmBreve'
import UltimasVendas from '@/components/dashboard/UltimasVendas'
import Topo from '@/components/layout/Topo'
import Indicador from '@/components/relatorios/Indicador'
import ReceitaMovel from '@/components/relatorios/ReceitaMovel'
import ResumoVendas, { notaLucro } from '@/components/relatorios/ResumoVendas'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Etiqueta from '@/components/ui/Etiqueta'
import { Figura } from '@/components/ui/LinhaMovel'
import Separadores from '@/components/ui/Separadores'
import Tabela from '@/components/ui/Tabela'
import { formatarHora, formatarKz } from '@/lib/formatos'
import { useAoVivo, useLigadoAoVivo } from '@/lib/aoVivo'
import { contar, t } from '@/lib/idioma'
import { useTelemovel } from '@/lib/telemovel'
import { mensagemErro } from '@/services/api'
import { buscarDashboard } from '@/services/dashboard'
import type { DadosDashboard, Periodo, PontoGrafico } from '@/types'

const periodos = ['Ontem', 'Hoje', 'Semana', 'Mês', 'Ano'] as const

const comparacoes: Record<Periodo, string> = {
  Ontem: 'face ao dia anterior',
  Hoje: 'face a ontem à mesma hora',
  Semana: 'face à mesma altura da semana passada',
  Mês: 'face à mesma altura do mês passado',
  Ano: 'face à mesma altura do ano passado',
}

function notaStock({ baixo, esgotados }: DadosDashboard['stock']) {
  if (baixo + esgotados === 0) return t('Stock em ordem')
  return `${t('{n} com stock baixo', { n: baixo })}, ${contar(esgotados, '{n} esgotado', '{n} esgotados')}`
}

// "-6,7% face a ontem a mesma hora"
function notaReceita(variacao: number | null, comparacao: string) {
  if (variacao === null) return undefined
  return `${variacao >= 0 ? '+' : ''}${variacao.toLocaleString('pt-PT')}% ${comparacao}`
}

// num dia, o grafico do telemovel so mostra as horas em que houve vendas
function horasComVendas(grafico: PontoGrafico[]) {
  if (!grafico[0]?.rotulo.includes(':')) return grafico
  const primeira = grafico.findIndex((p) => p.vendas > 0)
  const ultima = grafico.findLastIndex((p) => p.vendas > 0)
  return primeira === -1 ? grafico : grafico.slice(Math.max(0, primeira - 1), ultima + 2)
}

const iniciais = (nome: string) => nome.split(' ').slice(0, 2).map((n) => n[0]).join('').toUpperCase()

export default function DashboardPage() {
  const telemovel = useTelemovel()
  const [periodo, setPeriodo] = useState<Periodo>('Hoje')
  const [resposta, setResposta] = useState<{ periodo: Periodo; dados: DadosDashboard | null; erro: string; em: Date } | null>(null)
  // sobe quando chega um aviso de venda ou de stock, para voltar a pedir os numeros
  const [versao, setVersao] = useState(0)
  const aoVivo = useLigadoAoVivo()
  useAoVivo(['vendas', 'stock', 'clientes'], () => setVersao((v) => v + 1))

  useEffect(() => {
    let ativo = true
    buscarDashboard(periodo)
      .then((dados) => ativo && setResposta({ periodo, dados, erro: '', em: new Date() }))
      .catch((e) => {
        // numa atualizacao que falha fica com os numeros que ja tinha
        if (ativo) setResposta((r) => (r?.periodo === periodo && r.dados ? r : { periodo, dados: null, erro: mensagemErro(e, 'Não foi possível carregar o dashboard.'), em: new Date() }))
      })
    return () => { ativo = false }
  }, [periodo, versao])

  const atual = resposta?.periodo === periodo ? resposta : null
  const dados = atual?.dados
  const comparacao = t(comparacoes[periodo])
  const grafico = dados && telemovel ? horasComVendas(dados.grafico) : dados?.grafico ?? []

  return (
    <div className="px-4 pb-4 md:p-6 space-y-4 md:space-y-6">
      <Topo titulo="Tinany Market" dourado nota={dados?.so_minhas ? t('As tuas vendas') : t('Visão geral da loja')} />
      <div className="flex flex-col gap-3 md:gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="hidden md:block text-2xl font-bold text-gray-900">{t('Dashboard')}</h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-gray-600">
            <span className="hidden md:inline">{dados?.so_minhas ? t('As tuas vendas') : t('Visão geral da loja')}</span>
            {aoVivo && atual && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-green-700" title={t('Os números atualizam-se sozinhos quando há uma venda')}>
                <span className="relative flex w-2 h-2">
                  <span className="absolute inline-flex w-full h-full bg-green-500 rounded-full opacity-75 motion-safe:animate-ping" />
                  <span className="relative inline-flex w-2 h-2 bg-green-600 rounded-full" />
                </span>
                {t('Ao vivo')} · {t('atualizado às {hora}', { hora: formatarHora(atual.em) })}
              </span>
            )}
          </p>
        </div>
        <Separadores itens={periodos} ativo={periodo} onMudar={setPeriodo} />
      </div>

      {!atual && <Carregando />}
      <Alerta>{atual?.erro}</Alerta>

      {dados && (
        <>
          {telemovel && <ReceitaMovel receita={dados.totais.receita} nota={notaReceita(dados.variacao.receita, comparacao)} grafico={grafico} />}
          <div className={`grid gap-4 max-md:grid-cols-2 max-md:gap-2.5 max-md:[&>*:last-child:nth-child(even)]:col-span-2 sm:grid-cols-2 ${dados.totais.lucro === undefined ? 'xl:grid-cols-4' : 'lg:grid-cols-3 xl:grid-cols-5'}`}>
            <Indicador titulo={t('Receita')} valor={formatarKz(dados.totais.receita)} icone={DollarSign} variacao={dados.variacao.receita} comparacao={comparacao} className="max-md:hidden" />
            {dados.totais.lucro !== undefined && (
              <Indicador titulo={t('Lucro')} valor={dados.totais.lucro === null ? '-' : formatarKz(dados.totais.lucro)} icone={TrendingUp} nota={notaLucro(dados.totais)} />
            )}
            <Indicador titulo={t('Vendas pagas')} valor={dados.totais.vendas} icone={ShoppingCart} variacao={dados.variacao.vendas} comparacao={comparacao} />
            <Indicador titulo={t('Clientes novos')} valor={dados.clientes_novos} icone={Users} variacao={dados.variacao.clientes} comparacao={comparacao} />
            <Indicador titulo={t('Produtos')} valor={dados.stock.produtos} icone={Package} nota={notaStock(dados.stock)} />
          </div>

          <ResumoVendas grafico={grafico} pagamentos={dados.pagamentos} />

          <div className="grid items-start gap-4 lg:grid-cols-2 [&>*]:min-w-0">
            {dados.funcionarios && (
              <Cartao>
                <h2 className="mb-4 font-bold text-gray-900">{t('Melhores funcionários')}</h2>
                <Tabela
                  linhas={dados.funcionarios}
                  chave={(f) => f.id}
                  vazio={t('Sem vendas neste período')}
                  movel={(f, i) => ({
                    figura: <Figura>{iniciais(f.nome)}</Figura>,
                    titulo: f.nome,
                    nota: f.nivel && <span className="capitalize">{t(f.nivel)}</span>,
                    extra: i === 0 && f.vendas > 0 && <Etiqueta texto="Quem mais vendeu" cor="bg-green-100 text-green-800 font-semibold" />,
                    valor: formatarKz(f.total),
                    porBaixo: contar(f.vendas, '{n} venda', '{n} vendas'),
                  })}
                  colunas={[
                    { titulo: t('Funcionário'), mostrar: (f) => <><span className="font-semibold">{f.nome}</span><span className="block text-xs text-gray-600 capitalize">{f.nivel && t(f.nivel)}</span></> },
                    { titulo: t('Vendas'), direita: true, mostrar: (f) => f.vendas },
                    { titulo: t('Receita'), direita: true, mostrar: (f) => <span className="whitespace-nowrap">{formatarKz(f.total)}</span> },
                  ]}
                />
              </Cartao>
            )}
            <Cartao>
              <h2 className="mb-4 font-bold text-gray-900">{t('Produtos mais vendidos')}</h2>
              <Tabela
                linhas={dados.produtos}
                chave={(p) => p.id}
                vazio={t('Sem vendas neste período')}
                movel={(p, i) => ({
                  figura: <Figura>{i + 1}</Figura>,
                  titulo: p.nome,
                  nota: p.categoria ?? t('Sem categoria'),
                  valor: formatarKz(p.total),
                  porBaixo: contar(p.quantidade, '{n} vendido', '{n} vendidos'),
                })}
                colunas={[
                  { titulo: t('Produto'), mostrar: (p) => <><span className="font-semibold">{p.nome}</span><span className="block text-xs text-gray-600">{p.categoria ?? t('Sem categoria')}</span></> },
                  { titulo: t('Qtd.'), direita: true, mostrar: (p) => p.quantidade },
                  { titulo: t('Valor'), direita: true, mostrar: (p) => <span className="whitespace-nowrap">{formatarKz(p.total)}</span> },
                ]}
              />
            </Cartao>
            <AcabaEmBreve versao={versao} />
            {telemovel && <UltimasVendas versao={versao} />}
          </div>
        </>
      )}
    </div>
  )
}
