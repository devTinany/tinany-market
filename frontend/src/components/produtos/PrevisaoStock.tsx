'use client'

import { useEffect, useState } from 'react'
import { Minus, TrendingDown, TrendingUp } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Carregando from '@/components/ui/Carregando'
import DinheiroRepor from '@/components/ui/DinheiroRepor'
import Etiqueta from '@/components/ui/Etiqueta'
import Interruptor from '@/components/ui/Interruptor'
import Separadores from '@/components/ui/Separadores'
import Tabela from '@/components/ui/Tabela'
import { useAoVivo } from '@/lib/aoVivo'
import { formatarDia, formatarKz } from '@/lib/formatos'
import { contar, t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { verPrevisao } from '@/services/produtos'
import type { PrevisaoProduto, PrevisaoStock as Previsao } from '@/types'

const coberturas = ['7 dias', '14 dias', '30 dias'] as const
const dias = { '7 dias': 7, '14 dias': 14, '30 dias': 30 }

const coresConfianca = { alta: 'bg-green-100 text-green-800', média: 'bg-amber-100 text-amber-900', baixa: 'bg-gray-200 text-gray-700' }

function QuandoAcaba({ p }: { p: PrevisaoProduto }) {
  if (p.dias_restantes === null || p.acaba_em === null) return <span className="text-gray-500">{t('Sem vendas recentes')}</span>
  const cor = p.dias_restantes <= 3 ? 'text-red-700' : p.dias_restantes <= 7 ? 'text-amber-700' : 'text-gray-900'
  const texto = p.estoque <= 0 ? t('Esgotado') : p.dias_restantes < 1 ? t('Hoje') : contar(Math.floor(p.dias_restantes), 'em {n} dia', 'em {n} dias')
  return (
    <span className="block">
      <span className={`block font-semibold ${cor}`}>{texto}</span>
      {p.estoque > 0 && <span className="block text-xs text-gray-500">{formatarDia(p.acaba_em)}</span>}
    </span>
  )
}

function Tendencia({ tendencia }: { tendencia: PrevisaoProduto['tendencia'] }) {
  if (tendencia === 'sem vendas') return null
  const Icone = tendencia === 'a subir' ? TrendingUp : tendencia === 'a descer' ? TrendingDown : Minus
  const cor = tendencia === 'a subir' ? 'text-green-700' : tendencia === 'a descer' ? 'text-red-700' : 'text-gray-500'
  return <span className={`inline-flex items-center gap-1 text-xs ${cor}`}><Icone size={14} aria-hidden /> {t(tendencia)}</span>
}

export default function PrevisaoStock({ verCusto }: { verCusto: boolean }) {
  const [cobertura, setCobertura] = useState<(typeof coberturas)[number]>('14 dias')
  const [soComprar, setSoComprar] = useState(true)
  const [dados, setDados] = useState<Previsao | null>(null)
  const [erro, setErro] = useState('')
  const [versao, setVersao] = useState(0)
  // depois de cada venda as contas mudam
  useAoVivo(['vendas', 'stock'], () => setVersao((v) => v + 1))

  useEffect(() => {
    let ativo = true
    verPrevisao(dias[cobertura], soComprar)
      .then((d) => { if (ativo) { setDados(d); setErro('') } })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível calcular a previsão.')))
    return () => { ativo = false }
  }, [cobertura, soComprar, versao])

  const total = dados?.produtos.reduce((soma, p) => soma + (p.custo_sugestao ?? 0), 0) ?? 0

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-medium text-gray-600">{t('Comprar para')}</p>
          <Separadores itens={coberturas} ativo={cobertura} onMudar={setCobertura} />
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-700 max-md:w-full max-md:justify-between">
          <span aria-hidden>{t('Só o que é preciso comprar')}</span>
          <Interruptor ligado={soComprar} onMudar={setSoComprar} rotulo={t('Só o que é preciso comprar')} />
        </div>
      </div>

      <Alerta>{erro}</Alerta>
      {!dados && !erro && <Carregando />}
      {dados && (
        <>
        {verCusto && <DinheiroRepor dias={dias[cobertura]} valor={total} />}
        <div className="p-5 bg-cizento caixa-movel entra rounded-2xl">
          <Tabela
            linhas={dados.produtos}
            chave={(p) => p.id}
            vazio={soComprar ? t('Nada para comprar: o stock chega para estes dias') : t('Sem produtos')}
            movel={(p) => ({
              titulo: p.nome,
              nota: `${t('{n} em stock', { n: p.estoque })}, ${t('vende {n} por dia', { n: p.media_diaria.toLocaleString('pt-PT') })}`,
              extra: (
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <QuandoAcaba p={p} />
                  <Tendencia tendencia={p.tendencia} />
                  {p.dias_restantes !== null && <Etiqueta texto={t('confiança {n}', { n: t(p.confianca) })} cor={coresConfianca[p.confianca]} />}
                </span>
              ),
              valor: p.sugestao > 0 ? contar(p.sugestao, '{n} unidade', '{n} unidades') : '—',
              porBaixo: verCusto && p.custo_sugestao !== undefined && p.sugestao > 0 && formatarKz(p.custo_sugestao),
            })}
            colunas={[
              { titulo: t('Produto'), mostrar: (p) => <><span className="font-semibold">{p.nome}</span><span className="block text-xs text-gray-600">{p.categoria ?? t('Sem categoria')}</span></> },
              { titulo: t('Stock'), direita: true, mostrar: (p) => p.estoque },
              {
                titulo: t('Vende por dia'), direita: true, mostrar: (p) => (
                  <div>
                    <p>{p.media_diaria.toLocaleString('pt-PT')}</p>
                    <Tendencia tendencia={p.tendencia} />
                  </div>
                ),
              },
              { titulo: t('Acaba'), mostrar: (p) => <QuandoAcaba p={p} /> },
              {
                titulo: t('Comprar'), direita: true, mostrar: (p) => (
                  <div>
                    <p className="font-semibold">{p.sugestao > 0 ? contar(p.sugestao, '{n} unidade', '{n} unidades') : '—'}</p>
                    {verCusto && p.custo_sugestao !== undefined && p.sugestao > 0 && <p className="text-xs text-gray-500 whitespace-nowrap">{formatarKz(p.custo_sugestao)}</p>}
                  </div>
                ),
              },
              { titulo: t('Confiança'), mostrar: (p) => (p.dias_restantes === null ? null : <Etiqueta texto={p.confianca} cor={coresConfianca[p.confianca]} />) },
            ]}
          />
          {verCusto && total > 0 && (
            <p className="pt-4 mt-4 max-md:hidden text-sm text-right text-gray-700 border-t border-gray-300">
              {t('Custo estimado da compra:')} <span className="font-bold text-gray-900">{formatarKz(total)}</span>
            </p>
          )}
        </div>
        </>
      )}
    </div>
  )
}
