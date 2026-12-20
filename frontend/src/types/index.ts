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

// o MySQL devolve os valores em dinheiro como texto
export interface Produto {
  id: number
  nome: string
  preco: string
  preco_custo?: string | null
  estoque: number
  estoque_minimo: number
  imagem: string | null
  categoria_id: number | null
  fornecedor_id: number | null
  categoria_nome: string | null
  fornecedor_nome: string | null
}

export interface DadosProduto {
  nome: string
  preco: number
  preco_custo: number | null
  estoque?: number
  estoque_minimo: number
  categoria_id: number | null
  fornecedor_id: number | null
}

export interface FiltrosProduto {
  nome: string
  categoria_id: string
  situacao: string
  ordenar: string
  pagina: number
}

export interface PaginaProdutos {
  produtos: Produto[]
  total: number
  pagina: number
  totalPaginas: number
}

export interface Categoria {
  id: number
  nome: string
  descricao: string | null
  imagem: string | null
  total_produtos: number
}

export interface Fornecedor {
  id: number
  nome: string
  contacto: string | null
  email: string | null
  total_produtos: number
}

export interface MovimentoStock {
  id: number
  tipo: 'entrada' | 'saida' | 'ajuste' | 'venda'
  quantidade: number
  estoque_anterior: number | null
  estoque_novo: number | null
  motivo: string | null
  usuario_nome: string | null
  produto_nome: string
  criado_em: string
}
