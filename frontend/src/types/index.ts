export interface Usuario {
  id: number
  nome: string
  email: string
  tipo: 'admin' | 'funcionario'
}

export interface RespostaLogin {
  usuario: Usuario
  token: string
}

export type Periodo = 'Ontem' | 'Hoje' | 'Semana' | 'Mês' | 'Ano'

export interface PontoGrafico {
  time: string
  vendas: number
  receita: number
  lucro: number
}

export interface EstatisticasDashboard {
  total_revenue: number
  total_orders: number
  new_customers: number
  chart_data: PontoGrafico[]
  revenue_pie: { name: string; value: number; color: string }[]
}

export interface FuncionarioTop {
  name: string
  role: string
  sales: number
  avatar: string
}

export interface ProdutoTop {
  name: string
  category: string
  orders: number
  receita: number
}

export interface ResumoLoja {
  total_produtos: number
  total_clientes: number
  vendas_hoje: { quantidade: number; faturamento: number }
  vendas_mes: { quantidade: number; faturamento: number }
  alertas: { estoque_baixo: number; sem_estoque: number }
}
