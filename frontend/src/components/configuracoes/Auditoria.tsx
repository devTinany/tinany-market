'use client'

import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import Paginacao from '@/components/ui/Paginacao'
import Selecao from '@/components/ui/Selecao'
import Tabela from '@/components/ui/Tabela'
import { formatarData, formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { verAuditoria } from '@/services/auditoria'
import type { PaginaAuditoria, RegistoAuditoria } from '@/types'
import { Seccao } from './Seccao'

const tabelas: Record<string, string> = {
  produtos: 'Produto',
  categorias: 'Categoria',
  fornecedores: 'Fornecedor',
  clientes: 'Cliente',
  usuarios: 'Conta',
  permissoes: 'Permissão',
  configuracoes_loja: 'Dados da loja',
  promocoes: 'Promoção',
  vendas: 'Venda',
  encomendas: 'Encomenda',
  caixas: 'Caixa',
  movimentos_caixa: 'Movimento de caixa',
}

// os campos que mais aparecem, com um nome que se percebe
const campos: Record<string, string> = {
  nome: 'Nome',
  preco: 'Preço',
  preco_custo: 'Preço de custo',
  estoque: 'Stock',
  estoque_minimo: 'Stock mínimo',
  codigo_barras: 'Código de barras',
  status: 'Estado',
  estado: 'Estado',
  permitido: 'Permitido',
  bloqueado: 'Bloqueada',
  nivel_acesso_id: 'Nível',
  senha: 'Senha',
  email: 'Email',
  telefone: 'Telefone',
  valor_inicial: 'Valor inicial',
  valor_final: 'Valor contado',
  valor: 'Valor',
  tipo: 'Tipo',
  ativa: 'Ativa',
}

const dinheiro = ['preco', 'preco_custo', 'valor', 'valor_inicial', 'valor_final', 'total', 'desconto']
const simOuNao = ['permitido', 'bloqueado', 'ativa', 'iva_ligado', 'imprimir_sozinho']

// mostra o valor como se le no resto do sistema
function valor(v: unknown, campo = '') {
  if (v === null || v === undefined || v === '') return '—'
  if (simOuNao.includes(campo)) return Number(v) ? t('Sim') : t('Não')
  if (dinheiro.includes(campo) && !Number.isNaN(Number(v))) return formatarKz(Number(v))
  return typeof v === 'object' ? JSON.stringify(v) : String(v)
}

// numa linha criada ou apagada mostra-se so o essencial
function Mudancas({ registo }: { registo: RegistoAuditoria }) {
  const { antes, depois } = registo
  if (antes && depois) {
    return (
      <ul className="space-y-1">
        {Object.keys(depois).map((campo) => (
          <li key={campo} className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-gray-700">{t(campos[campo] ?? campo)}:</span>
            <span className="text-red-700 line-through decoration-red-300">{valor(antes[campo], campo)}</span>
            <ArrowRight size={12} className="text-gray-400" aria-label={t('passou a')} />
            <span className="font-semibold text-green-800">{valor(depois[campo], campo)}</span>
          </li>
        ))}
      </ul>
    )
  }
  const linha = depois ?? antes ?? {}
  const nome = linha.nome ?? linha.numero_venda ?? linha.descricao
  return <span className="text-gray-700">{nome ? valor(nome) : t('Sem detalhes')}</span>
}

export default function Auditoria() {
  const [tabela, setTabela] = useState('')
  const [pagina, setPagina] = useState(1)
  const [dados, setDados] = useState<PaginaAuditoria | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    verAuditoria({ tabela: tabela || undefined, pagina })
      .then((d) => { if (ativo) { setDados(d); setErro('') } })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar a auditoria.')))
    return () => { ativo = false }
  }, [tabela, pagina])

  return (
    <Seccao titulo={t('Auditoria')} texto={t('Quem mudou o quê e quando, com o valor de antes e o de depois. Este registo não se pode mudar nem apagar.')}>
      <Alerta>{erro}</Alerta>
      <div className="caixa-movel entra p-6 space-y-5 bg-white rounded-xl">
        <div className="max-w-xs">
          <Selecao
            rotulo={t('Mostrar')}
            value={tabela}
            onChange={(e) => { setTabela(e.target.value); setPagina(1) }}
            opcoes={[{ valor: '', texto: t('Tudo') }, ...Object.entries(tabelas).map(([valor, texto]) => ({ valor, texto: t(texto) }))]}
          />
        </div>
        {!dados && !erro && <Carregando />}
        {dados && (
          <>
            <Tabela
              linhas={dados.registos}
              chave={(r) => r.id}
              vazio={t('Ainda não há mudanças registadas')}
              movel={(r) => ({
                titulo: `${t(tabelas[r.tabela] ?? r.tabela)}${r.registo_id ? ` #${r.registo_id}` : ''}`,
                nota: `${t(r.acao)}, ${r.usuario_nome ?? t('Conta apagada')}, ${formatarData(r.criado_em)}`,
                extra: <><Mudancas registo={r} />{r.motivo && <span className="block">{t('Motivo: {motivo}', { motivo: r.motivo })}</span>}</>,
              })}
              colunas={[
                { titulo: t('Quando'), mostrar: (r) => <span className="whitespace-nowrap">{formatarData(r.criado_em)}</span> },
                { titulo: t('Quem'), mostrar: (r) => <span className="font-semibold">{r.usuario_nome ?? t('Conta apagada')}</span> },
                {
                  titulo: t('O quê'), mostrar: (r) => (
                    <div>
                      <p className="font-medium">{t(tabelas[r.tabela] ?? r.tabela)}{r.registo_id ? ` #${r.registo_id}` : ''}</p>
                      <p className="text-xs text-gray-500">{t(r.acao)}</p>
                    </div>
                  ),
                },
                {
                  titulo: t('Mudanças'), mostrar: (r) => (
                    <div className="space-y-1">
                      <Mudancas registo={r} />
                      {r.motivo && <p className="text-xs text-gray-500">{t('Motivo: {motivo}', { motivo: r.motivo })}</p>}
                    </div>
                  ),
                },
              ]}
            />
            <Paginacao pagina={dados.pagina} total={dados.totalPaginas} onMudar={setPagina} />
          </>
        )}
      </div>
    </Seccao>
  )
}
