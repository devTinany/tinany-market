export type Idioma = 'pt' | 'en' | 'fr'

export interface Preferencias {
  tema: 'claro' | 'escuro' | 'sistema'
  letra: 'pequena' | 'media' | 'grande'
  avisar_stock: boolean
  avisar_mensagens: boolean
  sino_toca: boolean
  formato_data: 'dma' | 'amd'
  hora_12: boolean
  idioma: Idioma
}

export interface Usuario {
  id: number
  nome: string
  email: string
  tipo: 'admin' | 'funcionario'
  imagem: string | null
  preferencias: Preferencias
}

export interface DadosPerfil {
  nome: string
  email: string
  telefone: string | null
  data_nascimento: string | null
  genero: 'masculino' | 'feminino' | null
  localizacao: string | null
  codigo_postal: string | null
}

export interface Perfil extends DadosPerfil {
  imagem: string | null
  nivel: string | null
  // null com o caixa fechado
  caixa_desde: string | null
  vendas_mes: number
  total_mes: number
}

export interface Sessao {
  id: string
  navegador: string | null
  criada_em: string
  vista_em: string
  atual: boolean
}

export interface Conta {
  id: number
  nome: string
  email: string
  imagem: string | null
  bloqueado: number
  tem_senha: number
  nivel_acesso_id: number
  nivel: string | null
}

export interface DadosConta {
  nome: string
  email: string
  senha: string
  nivel_acesso_id: number
  bloqueado: boolean
}

export interface NivelAcesso {
  id: number
  nome: string
  descricao: string | null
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
  iva: TotalIva[]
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
  codigo_barras: string | null
  preco: string
  preco_custo?: string | null
  // null: usa a taxa da loja
  iva: number | null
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
  codigo_barras: string | null
  preco: number
  preco_custo: number | null
  iva?: number | null
  estoque?: number
  estoque_minimo: number
  categoria_id: number | null
  fornecedor_id: number | null
  validade?: string
}

// uma linha do ficheiro do excel
export interface LinhaProduto {
  nome: string
  codigo_barras?: string
  preco: number
  preco_custo?: number
  iva?: number
  estoque?: number
  estoque_minimo?: number
  categoria?: string
  fornecedor?: string
}

export interface Validade {
  id: number
  produto_id: number
  validade: string
  // as que ainda devem estar na loja
  restam: number
  // abaixo de zero ja passou
  dias: number
}

export interface AVencer extends Validade {
  nome: string
  imagem: string | null
  estoque: number
  estoque_minimo: number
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

export interface Copia {
  nome: string
  feita_em: string
  tamanho: number
}

export interface EstadoCopias {
  copias: Copia[]
  pasta: string
  // segunda pasta, se houver
  extra: string | null
  falhou: boolean
  extra_falhou: boolean
  atrasada: boolean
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
  desconto: number
  promocao: string | null
}

export interface Carrinho {
  itens: ItemCarrinho[]
  subtotal: number
  desconto: number
  // promocao da compra toda
  promocao?: string | null
  total: number
}

export type EstadoVenda = 'pendente' | 'paga' | 'cancelada'
export type Metodo = 'dinheiro' | 'cartao' | 'multicaixa' | 'transferencia'

export interface Loja {
  nome: string
  endereco: string
  telefone: string
  nif: string
  slogan: string
  suporte: string
  metodos: Metodo[]
  iva_ligado: boolean
  iva: number
  // largura em milimetros
  papel: 80 | 58
  imprimir_sozinho: boolean
}

export interface TotalIva {
  taxa: number
  base: number
  iva: number
}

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
  iva: TotalIva[]
  itens: { id: number; produto_nome: string; imagem: string | null; quantidade: number; subtotal: string }[]
  pagamentos: { id: number; metodo: Metodo; valor_pago: string; troco: string }[]
  devolucoes: { id: number; produto_nome: string; quantidade: number; valor: string; voltou_ao_stock: number; motivo: string; criado_em: string; usuario_nome: string | null }[]
}

export interface FiltrosVenda {
  status: string
  pesquisa: string
  inicio: string
  fim: string
  pagina: number
  limite?: number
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

export interface ResumoNotificacoes {
  stock: number
  // lotes a acabar o prazo
  validades: number
  mensagens: number
  // mensagens internas, da equipa
  chat: number
}

export interface AlertaStock {
  id: number
  nome: string
  imagem: string | null
  estoque: number
  estoque_minimo: number
  categoria: string | null
  fornecedor: string | null
}

export interface Conversa {
  telefone: string
  // nome que a pessoa usa no whatsapp
  nome: string | null
  texto: string
  recebida_em: string
  por_ler: number
  cliente: { id: number; nome: string } | null
}

export interface Mensagem {
  id: number
  texto: string
  lida: number
  recebida_em: string
}

export type TipoPromocao = 'percentual' | 'fixo' | 'quantidade' | 'valor_minimo'
export type EstadoPromocao = 'ativa' | 'agendada' | 'desligada' | 'terminada'

export interface DadosPromocao {
  nome: string
  descricao: string | null
  tipo: TipoPromocao
  valor_desconto: number
  produto_id: number | null
  categoria_id: number | null
  quantidade_minima: number
  valor_minimo_compra: number
  data_inicio: string
  data_fim: string
}

export interface Promocao extends Omit<DadosPromocao, 'valor_desconto' | 'valor_minimo_compra'> {
  id: number
  valor_desconto: string
  valor_minimo_compra: string
  ativa: number
  estado: EstadoPromocao
  produto_nome: string | null
  categoria_nome: string | null
}

export type EstadoEncomenda = 'pendente' | 'em_preparacao' | 'pronta' | 'entregue' | 'cancelada'

export interface DadosEncomenda {
  cliente_id: number
  data_previsao: string
  observacoes: string
  total: number
}

export interface Encomenda {
  id: number
  numero_encomenda: string
  cliente_id: number
  cliente_nome: string
  usuario_nome: string | null
  total: string
  estado: EstadoEncomenda
  observacoes: string | null
  data_previsao: string | null
  criado_em: string
  atrasada: number | null
}

export interface DetalheEncomenda extends Encomenda {
  cliente_telefone: string | null
  venda_id: number | null
  numero_venda: string | null
  subtotal: number
  desconto: number
  itens: { id: number; produto_nome: string; imagem: string | null; quantidade: number; subtotal: string }[]
  historico: { id: number; estado_novo: EstadoEncomenda; observacoes: string | null; criado_em: string; usuario_nome: string | null }[]
}

export interface PaginaEncomendas {
  encomendas: Encomenda[]
  total: number
  pagina: number
  totalPaginas: number
}

export interface PessoaChat {
  id: number
  nome: string
  imagem: string | null
  nivel: string | null
  online: number
}

export interface ConversaChat {
  id: number
  nome: string
  equipa: number
  // a equipa onde estao todas as contas
  todos: number
  por_ler: number
  limpa_ate: number
  lida_por_todos: number
  pode_escrever: boolean
  membros: PessoaChat[]
  ultima: { id: number; usuario_id: number; autor: string; texto: string; anexo_nome: string | null; criada_em: string } | null
}

export interface MensagemChat {
  id: number
  usuario_id: number
  autor: string
  imagem: string | null
  texto: string
  anexo: 'jpg' | 'png' | 'webp' | 'pdf' | null
  anexo_nome: string | null
  criada_em: string
}

export interface ResultadoChat {
  id: number
  conversa_id: number
  usuario_id: number
  autor: string
  texto: string
  anexo_nome: string | null
  criada_em: string
}

export interface RegistoAuditoria {
  id: number
  usuario_id: number | null
  usuario_nome: string | null
  acao: string
  tabela: string
  registo_id: number | null
  antes: Record<string, unknown> | null
  depois: Record<string, unknown> | null
  motivo: string | null
  ip: string | null
  criado_em: string
}

export interface PaginaAuditoria {
  registos: RegistoAuditoria[]
  total: number
  pagina: number
  limite: number
  totalPaginas: number
}

export interface PrevisaoProduto {
  id: number
  nome: string
  categoria: string | null
  estoque: number
  estoque_minimo: number
  media_diaria: number
  dias_restantes: number | null
  acaba_em: string | null
  sugestao: number
  custo_sugestao?: number
  tendencia: 'a subir' | 'estável' | 'a descer' | 'sem vendas'
  confianca: 'alta' | 'média' | 'baixa'
  comprar: boolean
}

export interface PrevisaoStock {
  janela_dias: number
  cobertura_dias: number
  gerado_em: string
  produtos: PrevisaoProduto[]
}
