import BotaoNovo from '@/components/ui/BotaoNovo'
import Campo from '@/components/ui/Campo'
import Filtros from '@/components/ui/Filtros'
import Selecao from '@/components/ui/Selecao'
import { t } from '@/lib/idioma'
import type { Categoria, FiltrosProduto } from '@/types'

interface FiltrosProdutosProps {
  filtros: FiltrosProduto
  categorias: Categoria[]
  onMudar: (filtros: FiltrosProduto) => void
  // so quem pode editar tem o botao de criar
  onNovo?: () => void
}

export default function FiltrosProdutos({ filtros, categorias, onMudar, onNovo }: FiltrosProdutosProps) {
  const filtrar = (campo: 'nome' | 'categoria_id' | 'situacao' | 'ordenar') => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onMudar({ ...filtros, [campo]: e.target.value, pagina: 1 })

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end max-md:flex max-md:gap-2">
      <div className="max-md:flex-1 max-md:min-w-0"><Campo rotulo={t('Pesquisar')} type="search" placeholder={t('Nome ou código de barras')} value={filtros.nome} onChange={filtrar('nome')} /></div>
      <Filtros titulo={t('Filtros')} ativos={Boolean(filtros.categoria_id || filtros.situacao) || filtros.ordenar !== 'nome_asc'}>
        <Selecao rotulo={t('Categoria')} value={filtros.categoria_id} onChange={filtrar('categoria_id')} opcoes={[{ valor: '', texto: t('Todas') }, ...categorias.map((c) => ({ valor: c.id, texto: c.nome }))]} />
        <Selecao rotulo={t('Stock')} value={filtros.situacao} onChange={filtrar('situacao')} opcoes={[{ valor: '', texto: t('Todos') }, { valor: 'baixo', texto: t('Baixo') }, { valor: 'esgotado', texto: t('Esgotado') }]} />
        <Selecao
          rotulo={t('Ordenar')}
          value={filtros.ordenar}
          onChange={filtrar('ordenar')}
          opcoes={[
            { valor: 'nome_asc', texto: t('Nome (A-Z)') }, { valor: 'nome_desc', texto: t('Nome (Z-A)') },
            { valor: 'preco_asc', texto: t('Preço mais baixo') }, { valor: 'preco_desc', texto: t('Preço mais alto') },
            { valor: 'estoque_asc', texto: t('Menos stock') }, { valor: 'estoque_desc', texto: t('Mais stock') },
          ]}
        />
      </Filtros>
      {onNovo && <BotaoNovo onClick={onNovo}>{t('Novo produto')}</BotaoNovo>}
    </div>
  )
}
