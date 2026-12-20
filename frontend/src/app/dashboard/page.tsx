'use client'

import { useState, useEffect } from 'react'
import api from '@/services/api'
import {
  DollarSign, ShoppingCart, Users, Package,
  TrendingUp, TrendingDown
} from 'lucide-react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts'

const periodos = [
  { id: 'Ontem', label: 'Ontem' },
  { id: 'Hoje', label: 'Hoje' },
  { id: 'Semana', label: 'Semana' },
  { id: 'Mês', label: 'Mês' },
  { id: 'Ano', label: 'Ano' },
]

const CORES = ['#1a3c3a', '#b78d30', '#2a9d8f', '#dc2626', '#8b5cf6']

// texto do tooltip
function formatarValorGrafico(value: any, name: string): [string, string] {
  const label = name === 'vendas' ? 'Vendas' : name === 'receita' ? 'Receita' : 'Lucro'
  if (name === 'receita' || name === 'lucro') {
    return [`Kz ${Number(value || 0).toLocaleString()}`, label]
  }
  return [String(value || 0), label]
}

function formatarValorPizza(value: any): string {
  return `Kz ${Number(value || 0).toLocaleString()}`
}

// nomes dos metodos de pagamento
function traduzirPagamento(nome: string): string {
  const mapa: Record<string, string> = {
    'dinheiro': 'Dinheiro',
    'cartao': 'Cartão',
    'multicaixa': 'Multicaixa',
    'transferencia': 'Transferência',
    'mbway': 'MB Way',
    'referencia': 'Referência',
  }
  return mapa[nome.toLowerCase()] || nome
}

export default function DashboardPage() {
  const [periodo, setPeriodo] = useState('Hoje')
  const [carregando, setCarregando] = useState(true)

  const [resumo, setResumo] = useState({
    receita: 0, vendas: 0, clientes: 0, produtos: 0,
    receitaVar: 12.5, vendasVar: 8.2,
  })

  const [dadosGrafico, setDadosGrafico] = useState<any[]>([])
  const [categorias, setCategorias] = useState<any[]>([]) // métodos de pagamento
  const [melhoresFuncionarios, setMelhoresFuncionarios] = useState<any[]>([])
  const [produtosMaisVendidos, setProdutosMaisVendidos] = useState<any[]>([])

  useEffect(() => {
    let ativo = true

    async function carregar() {
      setCarregando(true)

      try {
        // totais e graficos
        try {
          const statsRes = await api.get(`/api/dashboard/stats?period=${periodo}`)
          if (!ativo) return
          const stats = statsRes.data.data

          setResumo((prev) => ({
            ...prev,
            receita: stats.total_revenue || 0,
            vendas: stats.total_orders || 0,
            clientes: stats.new_customers || 0,
          }))

          setDadosGrafico(stats.chart_data || [])

          setCategorias(
            (stats.revenue_pie || []).map((c: any, i: number) => ({
              nome: traduzirPagamento(c.name),
              valor: c.value,
              cor: c.color || CORES[i % CORES.length],
            }))
          )
          console.log('/stats OK —', stats.chart_data?.length, 'pontos |', stats.revenue_pie?.length, 'pagamentos')
        } catch (e: any) {
          console.error('/stats:', e.response?.status, e.response?.data || e.message)
        }

        // total de produtos
        try {
          const geralRes = await api.get(`/relatorios/dashboard`)
          if (!ativo) return
          setResumo((prev) => ({ ...prev, produtos: geralRes.data.total_produtos || 0 }))
        } catch (e: any) {
          console.error('/relatorios/dashboard:', e.response?.status)
        }

        // funcionários
        try {
          const empRes = await api.get(`/api/dashboard/employees?period=${periodo}`)
          if (!ativo) return
          setMelhoresFuncionarios(
            empRes.data.data.map((e: any) => ({
              nome: e.name, cargo: e.role, vendas: e.sales, avatar: e.avatar,
            }))
          )
        } catch (e: any) {
          console.error('/employees:', e.response?.status)
        }

        // produtos mais vendidos
        try {
          const prodRes = await api.get(`/api/dashboard/trending-products?period=${periodo}`)
          if (!ativo) return
          setProdutosMaisVendidos(
            prodRes.data.data.map((p: any, i: number) => ({
              nome: p.name, categoria: p.category, qtd: p.orders,
              receita: p.receita || 0, cor: CORES[i % CORES.length],
            }))
          )
        } catch (e: any) {
          console.error('/trending-products:', e.response?.status)
        }

      } finally {
        if (ativo) setCarregando(false)
      }
    }

    carregar()
    return () => { ativo = false }
  }, [periodo])

  const cards = [
    { titulo: 'Receita Total', valor: `Kz ${resumo.receita.toLocaleString()}`, var: resumo.receitaVar, icone: DollarSign, cor: '#1a3c3a' },
    { titulo: 'Vendas', valor: resumo.vendas, var: resumo.vendasVar, icone: ShoppingCart, cor: '#b78d30' },
    { titulo: 'Clientes', valor: resumo.clientes, var: 5.3, icone: Users, cor: '#2a9d8f' },
    { titulo: 'Produtos', valor: resumo.produtos, var: -2.1, icone: Package, cor: '#8b5cf6' },
  ]

  return (
    <div className="p-6 space-y-6">
      {/* titulo e filtros */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500">Visão geral do seu negócio</p>
        </div>

        <div className="flex items-center gap-10 border-b border-gray-200">
          {periodos.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriodo(p.id)}
              className={`relative pb-2.5 text-sm font-normal transition-all duration-300 ${
                periodo === p.id ? 'text-gray-800' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              {p.label}
              {periodo === p.id && (
                <span className="absolute bottom-0 left-0 right-0 h-px bg-dour rounded-full transition-all duration-300"></span>
              )}
            </button>
          ))}
        </div>
      </div>

      {carregando && (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-dour border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}

      {!carregando && (
        <>
          {/* cartoes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {cards.map((c) => {
              const Icone = c.icone
              const positivo = c.var >= 0
              return (
                <div key={c.titulo} className="bg-[#e8ecef] rounded-xl p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-white/70">
                      <Icone size={20} style={{ color: c.cor }} />
                    </div>
                    <span className={`flex items-center gap-1 text-xs font-semibold ${positivo ? 'text-green-600' : 'text-red-500'}`}>
                      {positivo ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                      {Math.abs(c.var)}%
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-gray-900">{c.valor}</p>
                  <p className="text-sm text-gray-500">{c.titulo}</p>
                </div>
              )
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* grafico de vendas */}
            <div className="lg:col-span-2 bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Desempenho de Vendas</h3>
              {dadosGrafico.length === 0 ? (
                <div className="flex items-center justify-center h-[300px] text-gray-400 text-sm">
                  Sem dados para o período <span className="ml-1 font-semibold text-dour">{periodo}</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={dadosGrafico} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                    <XAxis dataKey="time" stroke="#999" fontSize={11} />
                    <YAxis stroke="#999" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      }}
                      formatter={formatarValorGrafico}
                    />
                    <Legend
                      formatter={(value: string) =>
                        value === 'vendas' ? 'Vendas' : value === 'receita' ? 'Receita' : 'Lucro'
                      }
                    />
                    <Line type="monotone" dataKey="vendas" stroke="#1a3c3a" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} name="vendas" />
                    <Line type="monotone" dataKey="receita" stroke="#b78d30" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} name="receita" />
                    <Line type="monotone" dataKey="lucro" stroke="#2a9d8f" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} name="lucro" />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* metodos de pagamento */}
            <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Vendas por Pagamento</h3>
              {categorias.length === 0 ? (
                <div className="flex items-center justify-center h-[300px] text-gray-400 text-sm">Sem dados</div>
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={categorias} dataKey="valor" nameKey="nome" cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={2}>
                      {categorias.map((c, i) => <Cell key={i} fill={c.cor} />)}
                    </Pie>
                    <Tooltip formatter={formatarValorPizza} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* melhores funcionarios */}
            <div className="bg-[#e8ecef] rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Melhores Funcionários</h3>
                <select value={periodo} onChange={(e) => setPeriodo(e.target.value)} className="text-xs bg-white border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-dour cursor-pointer">
                  {periodos.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </div>
              <div className="flex items-center justify-between px-2 pb-3 border-b border-gray-300">
                <span className="text-xs font-medium text-gray-500">Funcionários</span>
                <span className="text-xs font-medium text-gray-500">Vendas</span>
              </div>
              <div className="divide-y divide-gray-300">
                {melhoresFuncionarios.length === 0 ? (
                  <p className="text-center text-gray-400 text-sm py-6">Sem dados</p>
                ) : melhoresFuncionarios.map((f, i) => (
                  <div key={i} className="flex items-center justify-between py-3 hover:bg-white/50 px-2 rounded-lg transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#1a3c3a] to-[#2d5a57] flex items-center justify-center text-white text-sm font-bold">
                        {f.avatar}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">{f.nome}</p>
                        <p className="text-xs text-gray-500">{f.cargo}</p>
                      </div>
                    </div>
                    <p className="text-sm font-bold text-gray-900">Kz {f.vendas.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* produtos mais vendidos */}
            <div className="bg-[#e8ecef] rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Produtos Mais Vendidos</h3>
                <select value={periodo} onChange={(e) => setPeriodo(e.target.value)} className="text-xs bg-white border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-dour cursor-pointer">
                  {periodos.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 px-2 pb-3 border-b border-gray-300">
                <span className="text-xs font-medium text-gray-500">Produto</span>
                <span className="text-xs font-medium text-gray-500 text-center">Qtd.</span>
                <span className="text-xs font-medium text-gray-500 text-right">Receita</span>
              </div>
              <div className="divide-y divide-gray-300">
                {produtosMaisVendidos.length === 0 ? (
                  <p className="text-center text-gray-400 text-sm py-6">Sem dados</p>
                ) : produtosMaisVendidos.map((p, i) => (
                  <div key={i} className="grid grid-cols-3 items-center py-3 hover:bg-white/50 px-2 rounded-lg transition-colors cursor-pointer">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white" style={{ backgroundColor: p.cor }}>
                        {p.categoria}
                      </span>
                      <p className="text-sm font-bold text-gray-900 truncate">{p.nome}</p>
                    </div>
                    <p className="text-sm font-bold text-gray-900 text-center">{p.qtd}</p>
                    <p className="text-sm font-bold text-gray-900 text-right">Kz {p.receita.toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}