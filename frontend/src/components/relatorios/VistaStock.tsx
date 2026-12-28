'use client'

import { useEffect, useState } from 'react'
import { Package } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import { Figura } from '@/components/ui/LinhaMovel'
import Tabela from '@/components/ui/Tabela'
import { formatarKz } from '@/lib/formatos'
import { contar, t } from '@/lib/idioma'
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
      <div className={`grid gap-4 max-md:grid-cols-2 max-md:gap-2.5 max-md:[&>*:last-child:nth-child(odd)]:col-span-2 sm:grid-cols-2 ${dados.valor_custo === undefined ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
        <Indicador titulo={t('Produtos')} valor={dados.produtos} nota={t('{n} unidades em stock', { n: dados.unidades.toLocaleString('pt-PT') })} />
        <Indicador titulo={t('Valor a preço de venda')} valor={formatarKz(dados.valor_venda)} />
        {dados.valor_custo !== undefined && (
          <Indicador
            titulo={t('Valor a preço de custo')}
            valor={dados.valor_custo === null ? '-' : formatarKz(dados.valor_custo)}
            nota={dados.sem_custo ? contar(dados.sem_custo, '{n} produto sem preço de custo', '{n} produtos sem preço de custo') : undefined}
          />
        )}
        <Indicador titulo={t('Produtos a repor')} valor={dados.repor.length} nota={contar(dados.esgotados, '{n} esgotado', '{n} esgotados')} />
      </div>
      <Cartao>
        <h2 className="mb-4 font-bold text-gray-900">{t('A repor')}</h2>
        <Tabela
          linhas={dados.repor}
          chave={(p) => p.id}
          vazio={t('Nenhum produto precisa de reposição')}
          movel={(p) => ({
            figura: <Figura><Package size={20} aria-hidden /></Figura>,
            titulo: p.nome,
            nota: [p.categoria ?? t('Sem categoria'), p.fornecedor].filter(Boolean).join(', '),
            valor: t('{n} em stock', { n: p.estoque }),
            porBaixo: t('mínimo {n}', { n: p.estoque_minimo }),
          })}
          colunas={[
            { titulo: t('Produto'), mostrar: (p) => <span className="font-semibold">{p.nome}</span> },
            { titulo: t('Categoria'), mostrar: (p) => p.categoria ?? t('Sem categoria') },
            { titulo: t('Fornecedor'), mostrar: (p) => p.fornecedor ?? '-' },
            { titulo: t('Stock'), direita: true, mostrar: (p) => p.estoque },
            { titulo: t('Mínimo'), direita: true, mostrar: (p) => p.estoque_minimo },
          ]}
        />
      </Cartao>
    </div>
  )
}
