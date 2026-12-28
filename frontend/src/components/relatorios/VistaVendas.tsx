'use client'

import { useEffect, useState } from 'react'
import { Calendar } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Filtros from '@/components/ui/Filtros'
import { formatarDia, formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { useTelemovel } from '@/lib/telemovel'
import { mensagemErro } from '@/services/api'
import { relatorioVendas } from '@/services/relatorios'
import type { RelatorioVendas } from '@/types'
import Indicador from './Indicador'
import ReceitaMovel from './ReceitaMovel'
import ResumoVendas, { notaLucro } from './ResumoVendas'
import TabelasVendas from './TabelasVendas'

// data local no formato 2026-12-31
const textoData = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const atalhos = ['Últimos 7 dias', 'Este mês', 'Mês passado', 'Este ano'] as const

function intervalo(atalho: (typeof atalhos)[number]) {
  const hoje = new Date()
  const [ano, mes, dia] = [hoje.getFullYear(), hoje.getMonth(), hoje.getDate()]
  const [inicio, fim] = {
    'Últimos 7 dias': [new Date(ano, mes, dia - 6), hoje],
    'Este mês': [new Date(ano, mes, 1), hoje],
    'Mês passado': [new Date(ano, mes - 1, 1), new Date(ano, mes, 0)],
    'Este ano': [new Date(ano, 0, 1), hoje],
  }[atalho]
  return { inicio: textoData(inicio), fim: textoData(fim) }
}

export default function VistaVendas() {
  const telemovel = useTelemovel()
  const [datas, setDatas] = useState(() => intervalo('Este mês'))
  const [dados, setDados] = useState<RelatorioVendas | null>(null)
  const [erro, setErro] = useState('')
  const { inicio, fim } = datas

  useEffect(() => {
    if (!inicio || !fim) return
    let ativo = true
    const espera = setTimeout(() => {
      relatorioVendas(inicio, fim)
        .then((d) => { if (ativo) { setDados(d); setErro('') } })
        .catch((e) => { if (ativo) { setDados(null); setErro(mensagemErro(e, 'Não foi possível gerar o relatório.')) } })
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [inicio, fim])

  const totais = dados?.totais
  const escolhido = atalhos.find((a) => intervalo(a).inicio === inicio && intervalo(a).fim === fim)
  const periodo = escolhido ? t(escolhido) : inicio && fim ? `${formatarDia(inicio)} - ${formatarDia(fim)}` : t('Período')

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <Filtros titulo={t('Período')} texto={periodo} icone={Calendar}>
        <Campo rotulo={t('De')} type="date" value={inicio} max={fim || undefined} onChange={(e) => setDatas({ ...datas, inicio: e.target.value })} />
        <Campo rotulo={t('Até')} type="date" value={fim} min={inicio || undefined} onChange={(e) => setDatas({ ...datas, fim: e.target.value })} />
        <div className="contents max-md:grid max-md:grid-cols-2 max-md:gap-2">
          {atalhos.map((nome) => <Botao key={nome} variante="secundario" aria-pressed={nome === escolhido} onClick={() => setDatas(intervalo(nome))} className="max-md:px-2 max-md:aria-pressed:outline-2 max-md:aria-pressed:outline-dour">{t(nome)}</Botao>)}
        </div>
        </Filtros>
      </div>

      <Alerta>{erro}</Alerta>
      {!dados && !erro && <Carregando />}
      {dados && totais && (
        <>
          {telemovel && <ReceitaMovel receita={totais.receita} nota={periodo} grafico={dados.grafico} />}
          <div className={`grid gap-4 max-md:grid-cols-2 max-md:gap-2.5 max-md:[&>*:last-child:nth-child(even)]:col-span-2 sm:grid-cols-2 ${totais.lucro === undefined ? 'lg:grid-cols-3' : 'lg:grid-cols-4'}`}>
            <Indicador titulo={t('Receita')} valor={formatarKz(totais.receita)} className="max-md:hidden" />
            <Indicador titulo={t('Vendas pagas')} valor={totais.vendas} />
            <Indicador titulo={t('Valor médio por venda')} valor={formatarKz(totais.ticket_medio)} />
            {totais.lucro !== undefined && <Indicador titulo={t('Lucro')} valor={totais.lucro === null ? '-' : formatarKz(totais.lucro)} nota={notaLucro(totais)} />}
          </div>
          <ResumoVendas grafico={dados.grafico} pagamentos={dados.pagamentos} />
          <TabelasVendas dados={dados} />
        </>
      )}
    </div>
  )
}
