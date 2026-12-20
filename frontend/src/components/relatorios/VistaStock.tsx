'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Tabela from '@/components/ui/Tabela'
import { formatarKz } from '@/lib/formatos'
import { mensagemErro } from '@/services/api'
import { relatorioStock } from '@/services/relatorios'
import type { RelatorioStock } from '@/types'
import Indicador from './Indicador'

export default function VistaStock() {
  const [dados, setDados] = useState<RelatorioStock | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    relatorioStock()
      .then((d) => ativo && setDados(d))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível gerar o relatório.')))
    return () => { ativo = false }
  }, [])

  if (erro) return <Alerta>{erro}</Alerta>
  if (!dados) return <Carregando />

  return (
    <div className="space-y-6">
      <div className={`grid gap-4 sm:grid-cols-2 ${dados.valor_custo === undefined ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
        <Indicador titulo="Produtos" valor={dados.produtos} nota={`${dados.unidades.toLocaleString('pt-PT')} unidades em stock`} />
        <Indicador titulo="Valor a preço de venda" valor={formatarKz(dados.valor_venda)} />
        {dados.valor_custo !== undefined && (
          <Indicador
            titulo="Valor a preço de custo"
            valor={dados.valor_custo === null ? '-' : formatarKz(dados.valor_custo)}
            nota={dados.sem_custo ? `${dados.sem_custo} ${dados.sem_custo === 1 ? 'produto' : 'produtos'} sem preço de custo` : undefined}
          />
        )}
        <Indicador titulo="Produtos a repor" valor={dados.repor.length} nota={`${dados.esgotados} ${dados.esgotados === 1 ? 'esgotado' : 'esgotados'}`} />
      </div>
      <Cartao>
        <h2 className="mb-4 font-bold text-gray-900">A repor</h2>
        <Tabela
          linhas={dados.repor}
          chave={(p) => p.id}
          vazio="Nenhum produto precisa de reposição"
          colunas={[
            { titulo: 'Produto', mostrar: (p) => <span className="font-semibold">{p.nome}</span> },
            { titulo: 'Categoria', mostrar: (p) => p.categoria ?? 'Sem categoria' },
            { titulo: 'Fornecedor', mostrar: (p) => p.fornecedor ?? '-' },
            { titulo: 'Stock', direita: true, mostrar: (p) => p.estoque },
            { titulo: 'Mínimo', direita: true, mostrar: (p) => p.estoque_minimo },
          ]}
        />
      </Cartao>
    </div>
  )
}
