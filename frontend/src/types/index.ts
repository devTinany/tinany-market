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
  rotulo: string
  vendas: number
  // null: ainda nao chegou
  receita: number | null
  // null: falta o custo dos produtos
  lucro?: number | null
}

export interface TotaisVendas {
  vendas: number
  receita: number
  ticket_medio: number
  // so o admin recebe o lucro; null quando faltam os custos
  lucro?: number | null
  vendas_com_custo?: number
}

export interface TotalPagamento {
  metodo: string
  vendas: number
  total: number
}

export interface TotalProduto {
  id: number
  nome: string
  categoria: string | null
  quantidade: number
  total: number
}

export interface TotalPessoa {
  id: number
  nome: string
  nivel?: string | null
  vendas: number
  total: number
}

export interface DadosDashboard {
  so_minhas: boolean
  totais: TotaisVendas
  clientes_novos: number
  variacao: { receita: number | null; vendas: number | null; clientes: number | null }
  grafico: PontoGrafico[]
  pagamentos: TotalPagamento[]
  produtos: TotalProduto[]
  funcionarios: TotalPessoa[] | null
  stock: { produtos: number; baixo: number; esgotados: number }
}

export interface RelatorioVendas {
  agrupar: 'dia' | 'mes'
  totais: TotaisVendas
  grafico: PontoGrafico[]
  pagamentos: TotalPagamento[]
  categorias: { nome: string; quantidade: number; total: number }[]
  produtos: TotalProduto[]
  funcionarios: TotalPessoa[]
  clientes: TotalPessoa[]
}

export interface RelatorioStock {
  produtos: number
  baixo: number
  esgotados: number
  unidades: number
  valor_venda: number
  valor_custo?: number | null
  sem_custo?: number
  repor: { id: number; nome: string; estoque: number; estoque_minimo: number; categoria: string | null; fornecedor: string | null }[]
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
  limite?: number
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

export interface DadosCliente {
  nome: string
  telefone: string | null
  email: string | null
  endereco: string | null
  nif: string | null
}

export interface Cliente extends DadosCliente {
  id: number
  pontos: number
  num_compras: number
  total_gasto: string
  ultima_compra: string | null
}

export interface PaginaClientes {
  clientes: Cliente[]
  total: number
  pagina: number
  totalPaginas: number
}

export interface ItemCarrinho {
  produto_id: number
  nome: string
  preco_unitario: number
  quantidade: number
  subtotal: number
  estoque: number
  imagem: string | null
}

export interface Carrinho {
  itens: ItemCarrinho[]
  subtotal: number
  desconto: number
  total: number
}

export type EstadoVenda = 'pendente' | 'paga' | 'cancelada'
export type Metodo = 'dinheiro' | 'cartao' | 'multicaixa' | 'transferencia'

export interface Venda {
  id: number
  numero_venda: string
  total: string
  status: EstadoVenda
  data_venda: string
  vendedor: string | null
  cliente: string | null
}

export interface DetalheVenda extends Venda {
  subtotal: number
  desconto: number
  itens: { id: number; produto_nome: string; imagem: string | null; quantidade: number; subtotal: string }[]
  pagamentos: { id: number; metodo: Metodo; valor_pago: string; troco: string }[]
}

export interface FiltrosVenda {
  status: string
  pesquisa: string
  inicio: string
  fim: string
  pagina: number
  cliente_id?: number
}

export interface PaginaVendas {
  vendas: Venda[]
  total: number
  pagina: number
  totalPaginas: number
}

export interface Caixa {
  id: number
  usuario_id: number
  usuario_nome: string | null
  data_abertura: string
  data_fechamento: string | null
  valor_inicial: string
  valor_final: string | null
  status: 'aberto' | 'fechado'
  observacoes: string | null
}

export interface DetalheCaixa extends Caixa {
  movimentos: { id: number; tipo: 'entrada' | 'saida'; valor: string; descricao: string | null; criado_em: string }[]
  resumo: {
    valor_inicial: number
    total_entradas: number
    total_saidas: number
    saldo_esperado: number
    valor_final: number | null
    diferenca: number | null
  }
}
