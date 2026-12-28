'use client'

import { useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import Confirmar from '@/components/ui/Confirmar'
import Modal from '@/components/ui/Modal'
import PainelLateral from '@/components/ui/PainelLateral'
import { t } from '@/lib/idioma'
import { useListaProdutos } from '@/lib/listaProdutos'
import { eliminarProduto } from '@/services/produtos'
import type { Categoria, Fornecedor, Produto } from '@/types'
import AcoesExcel from './AcoesExcel'
import FichaProduto from './FichaProduto'
import FiltrosProdutos from './FiltrosProdutos'
import FormProduto from './FormProduto'
import StockProduto from './StockProduto'
import TabelaProdutos, { estadoStock } from './TabelaProdutos'

interface ListaProdutosProps {
  categorias: Categoria[]
  fornecedores: Fornecedor[]
  podeEditar: boolean
  pesquisa: string
  onMudou: () => void
}

export default function ListaProdutos({ categorias, fornecedores, podeEditar, pesquisa, onMudou }: ListaProdutosProps) {
  const { filtros, setFiltros, dados, erro, setErro, recarregar } = useListaProdutos(pesquisa)
  const [form, setForm] = useState<{ aberto: boolean; produto: Produto | null }>({ aberto: false, produto: null })
  const [ficha, setFicha] = useState<Produto | null>(null)
  const [stock, setStock] = useState<Produto | null>(null)
  const [aEliminar, setAEliminar] = useState<Produto | null>(null)

  function atualizar() {
    recarregar()
    onMudou()
  }

  return (
    <section className="space-y-4">
      <FiltrosProdutos filtros={filtros} categorias={categorias} onMudar={setFiltros} onNovo={podeEditar ? () => setForm({ aberto: true, produto: null }) : undefined} />
      <AcoesExcel podeEditar={podeEditar} onErro={setErro} onImportado={atualizar} />

      <Alerta>{erro}</Alerta>
      {!dados && !erro && <Carregando />}
      {dados && (
        <TabelaProdutos
          dados={dados}
          podeEditar={podeEditar}
          onFicha={setFicha}
          onStock={setStock}
          onEditar={(produto) => setForm({ aberto: true, produto })}
          onEliminar={setAEliminar}
          onPagina={(pagina) => setFiltros({ ...filtros, pagina })}
        />
      )}

      <Modal aberto={ficha !== null} titulo={ficha?.nome ?? ''} onFechar={() => setFicha(null)}>
        {ficha && (
          <FichaProduto
            produto={ficha}
            estado={estadoStock(ficha)}
            podeEditar={podeEditar}
            onStock={() => { setFicha(null); setStock(ficha) }}
            onEditar={() => { setFicha(null); setForm({ aberto: true, produto: ficha }) }}
            onEliminar={() => { setFicha(null); setAEliminar(ficha) }}
          />
        )}
      </Modal>
      <Modal aberto={form.aberto} titulo={form.produto ? t('Editar produto') : t('Novo produto')} onFechar={() => setForm({ aberto: false, produto: null })}>
        <FormProduto
          produto={form.produto}
          categorias={categorias}
          fornecedores={fornecedores}
          onGuardado={() => { setForm({ aberto: false, produto: null }); atualizar() }}
        />
      </Modal>

      <PainelLateral aberto={stock !== null} titulo={t('Stock')} onFechar={() => setStock(null)}>
        {stock && <StockProduto produto={stock} podeEditar={podeEditar} onMudou={atualizar} />}
      </PainelLateral>

      <Confirmar
        aberto={aEliminar !== null}
        titulo={t('Eliminar produto')}
        texto={t('Eliminar "{nome}"? O histórico de stock dele também é apagado.', { nome: aEliminar?.nome ?? '' })}
        onConfirmar={async () => { if (aEliminar) { await eliminarProduto(aEliminar.id); atualizar() } }}
        onFechar={() => setAEliminar(null)}
      />
    </section>
  )
}
