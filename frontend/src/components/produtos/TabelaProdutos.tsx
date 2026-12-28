import { Boxes } from 'lucide-react'
import AcoesLinha from '@/components/ui/AcoesLinha'
import Cartao from '@/components/ui/Cartao'
import Etiqueta from '@/components/ui/Etiqueta'
import Foto from '@/components/ui/Foto'
import Paginacao from '@/components/ui/Paginacao'
import Tabela, { type Coluna } from '@/components/ui/Tabela'
import { formatarKz } from '@/lib/formatos'
import { contar, t } from '@/lib/idioma'
import type { PaginaProdutos, Produto } from '@/types'

export function estadoStock(p: Produto) {
  if (p.estoque === 0) return { texto: t('Esgotado'), cor: 'bg-red-100 text-red-700' }
  if (p.estoque <= p.estoque_minimo) return { texto: t('Baixo'), cor: 'bg-amber-100 text-amber-800' }
  return { texto: t('Normal'), cor: 'bg-green-100 text-green-800' }
}

interface TabelaProdutosProps {
  dados: PaginaProdutos
  podeEditar: boolean
  onFicha: (produto: Produto) => void
  onStock: (produto: Produto) => void
  onEditar: (produto: Produto) => void
  onEliminar: (produto: Produto) => void
  onPagina: (pagina: number) => void
}

export default function TabelaProdutos({ dados, podeEditar, onFicha, onStock, onEditar, onEliminar, onPagina }: TabelaProdutosProps) {
  const colunas: Coluna<Produto>[] = [
    {
      titulo: t('Produto'),
      mostrar: (p) => (
        <div className="flex items-center gap-3 min-w-44">
          <Foto imagem={p.imagem} tamanho={40} />
          <span>
            <span className="block font-semibold">{p.nome}</span>
            {p.codigo_barras && <span className="block text-xs text-gray-600">{p.codigo_barras}</span>}
          </span>
        </div>
      ),
    },
    { titulo: t('Categoria'), mostrar: (p) => p.categoria_nome ?? t('Sem categoria') },
    { titulo: t('Preço'), direita: true, mostrar: (p) => <span className="whitespace-nowrap">{formatarKz(p.preco)}</span> },
    {
      titulo: t('Stock'),
      direita: true,
      mostrar: (p) => (
        <span className="inline-flex items-center gap-2">
          {p.estoque}
          <span className={`px-2 py-0.5 text-xs rounded-full ${estadoStock(p).cor}`}>{estadoStock(p).texto}</span>
        </span>
      ),
    },
    {
      titulo: t('Ações'),
      direita: true,
      mostrar: (p) => (
        <div className="flex justify-end gap-1">
          <button type="button" onClick={() => onStock(p)} aria-label={t('Stock de {nome}', { nome: p.nome })} title={t('Stock')} className="p-2 rounded-lg hover:bg-white"><Boxes size={16} /></button>
          {podeEditar && <AcoesLinha nome={p.nome} onEditar={() => onEditar(p)} onEliminar={() => onEliminar(p)} />}
        </div>
      ),
    },
  ]

  return (
    <Cartao>
      <Tabela colunas={colunas} linhas={dados.produtos} chave={(p) => p.id} vazio={t('Nenhum produto encontrado')}
        movel={(p) => ({
          figura: <Foto imagem={p.imagem} tamanho={42} />,
          titulo: p.nome,
          nota: p.categoria_nome ?? t('Sem categoria'),
          valor: formatarKz(p.preco),
          porBaixo: p.estoque > p.estoque_minimo
            ? t('{n} em stock', { n: p.estoque })
            : <Etiqueta texto={p.estoque === 0 ? 'Esgotado' : t('Restam {n}', { n: p.estoque })} cor={estadoStock(p).cor} />,
          onClick: () => onFicha(p),
        })}
      />
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-gray-600">
        <span>{contar(dados.total, '{n} produto', '{n} produtos')}</span>
        <Paginacao pagina={dados.pagina} total={dados.totalPaginas} onMudar={onPagina} />
      </div>
    </Cartao>
  )
}
