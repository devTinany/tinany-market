'use client'

import { useEffect, useState } from 'react'
import { Eye, Wallet } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import { Figura } from '@/components/ui/LinhaMovel'
import Modal from '@/components/ui/Modal'
import PainelLateral from '@/components/ui/PainelLateral'
import Tabela from '@/components/ui/Tabela'
import FormCaixa from '@/components/vendas/FormCaixa'
import ResumoCaixa from '@/components/vendas/ResumoCaixa'
import { useVendas } from '@/context/vendas'
import { formatarData, formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { buscarCaixa, listarCaixas } from '@/services/caixa'
import type { Caixa, DetalheCaixa } from '@/types'

export default function CaixaPage() {
  const { caixa, erro: erroInicial, pode, atualizarCaixa } = useVendas()
  const [caixas, setCaixas] = useState<Caixa[]>([])
  const [versao, setVersao] = useState(0)
  const [aVer, setAVer] = useState<DetalheCaixa | null>(null)
  const [janela, setJanela] = useState<'fechar' | 'movimento' | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    listarCaixas()
      .then((lista) => ativo && setCaixas(lista))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar os caixas.')))
    return () => { ativo = false }
  }, [versao])

  async function atualizar() {
    setJanela(null)
    setAVer(null)
    setVersao((v) => v + 1)
    try {
      await atualizarCaixa()
      setErro('')
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível atualizar o caixa.'))
    }
  }

  async function ver(id: number) {
    try {
      setAVer(await buscarCaixa(id))
      setErro('')
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível abrir este caixa.'))
    }
  }

  return (
    <div className="px-4 pb-4 md:p-6">
      <CabecalhoPagina titulo={t('Caixa')} caminho={[t('Vendas'), t('Caixa')]} voltar="/dashboard/vendas" />
      <div className="space-y-6">
        <Alerta>{erro || erroInicial}</Alerta>
        {caixa === undefined && !erroInicial && <Carregando />}

        <div className="grid items-start gap-6 lg:grid-cols-2 [&>*]:min-w-0">
          {caixa === null && (
            <Cartao className="[&_input]:bg-white">
              <h2 className="mb-4 font-bold text-gray-900">{t('O teu caixa está fechado')}</h2>
              {pode('caixa.abrir') ? <FormCaixa acao="abrir" onFeito={atualizar} /> : <p className="text-sm text-gray-700">{t('A tua conta não pode abrir caixas.')}</p>}
            </Cartao>
          )}

          {caixa && (
            <Cartao>
              <h2 className="font-bold text-gray-900">{t('Caixa aberto')}</h2>
              <p className="mb-5 text-sm text-gray-600">{t('Desde {data}', { data: formatarData(caixa.data_abertura) })}</p>
              <ResumoCaixa caixa={caixa} />
              <div className="grid gap-3 mt-5 sm:grid-cols-2">
                {pode('caixa.abrir') && <Botao variante="claro" onClick={() => setJanela('movimento')}>{t('Entrada ou saída')}</Botao>}
                {pode('caixa.fechar') && <Botao onClick={() => setJanela('fechar')}>{t('Fechar caixa')}</Botao>}
              </div>
            </Cartao>
          )}

          <Cartao>
            <h2 className="mb-4 font-bold text-gray-900">{t('Histórico')}</h2>
            <Tabela
              linhas={caixas}
              chave={(c) => c.id}
              vazio={t('Ainda não há caixas')}
              movel={(c) => ({
                figura: <Figura><Wallet size={20} aria-hidden /></Figura>,
                titulo: formatarData(c.data_abertura),
                nota: c.usuario_nome,
                valor: c.valor_final === null ? t('Aberto') : formatarKz(c.valor_final),
                porBaixo: c.valor_final === null ? undefined : t('Contado'),
                onClick: () => ver(c.id),
              })}
              colunas={[
                { titulo: t('Abertura'), mostrar: (c) => <><span className="whitespace-nowrap">{formatarData(c.data_abertura)}</span><span className="block text-xs text-gray-600">{c.usuario_nome}</span></> },
                { titulo: t('Estado'), mostrar: (c) => (c.status === 'aberto' ? t('Aberto') : t('Fechado')) },
                { titulo: t('Contado'), direita: true, mostrar: (c) => <span className="whitespace-nowrap">{c.valor_final === null ? '-' : formatarKz(c.valor_final)}</span> },
                { titulo: t('Ver'), direita: true, mostrar: (c) => <button type="button" onClick={() => ver(c.id)} aria-label={t('Ver caixa de {data}', { data: formatarData(c.data_abertura) })} className="p-2 rounded-lg hover:bg-white"><Eye size={16} /></button> },
              ]}
            />
          </Cartao>
        </div>
      </div>

      <Modal aberto={janela !== null && Boolean(caixa)} titulo={janela === 'fechar' ? t('Fechar caixa') : t('Entrada ou saída')} onFechar={() => setJanela(null)}>
        {janela && caixa && <FormCaixa acao={janela} caixaId={caixa.id} saldo={caixa.resumo.saldo_esperado} onFeito={atualizar} />}
      </Modal>

      <PainelLateral aberto={aVer !== null} titulo={t('Caixa')} onFechar={() => setAVer(null)}>
        {aVer && (
          <div className="space-y-6">
            <p className="text-sm text-gray-700">{aVer.usuario_nome}, {formatarData(aVer.data_abertura)}{aVer.data_fechamento && ` ${t('até {data}', { data: formatarData(aVer.data_fechamento) })}`}</p>
            <ResumoCaixa caixa={aVer} />
            {aVer.status === 'aberto' && pode('caixa.fechar') && <FormCaixa acao="fechar" caixaId={aVer.id} saldo={aVer.resumo.saldo_esperado} onFeito={atualizar} />}
          </div>
        )}
      </PainelLateral>
    </div>
  )
}
