'use client'

import { useEffect, useState } from 'react'
import StockProduto from '@/components/produtos/StockProduto'
import { EtiquetaPrazo } from '@/components/produtos/Validades'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Etiqueta from '@/components/ui/Etiqueta'
import Foto from '@/components/ui/Foto'
import PainelLateral from '@/components/ui/PainelLateral'
import { useAuth } from '@/context/AuthContext'
import { useNotificacoes } from '@/context/notificacao'
import { formatarDia } from '@/lib/formatos'
import { contar, t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { listarAlertas } from '@/services/notificacoes'
import { listarAVencer } from '@/services/produtos'
import type { AlertaStock, AVencer } from '@/types'
import AvisoCopias from './AvisoCopias'

export default function Alertas() {
  const { usuario } = useAuth()
  const { stock, validades, atualizar } = useNotificacoes()
  const [alertas, setAlertas] = useState<AlertaStock[] | null>(null)
  const [aVencer, setAVencer] = useState<AVencer[]>([])
  const [versao, setVersao] = useState(0)
  const [aRepor, setARepor] = useState<Pick<AlertaStock, 'id' | 'nome' | 'imagem' | 'estoque' | 'estoque_minimo'> | null>(null)
  const [erro, setErro] = useState('')

  // volta a carregar quando o numero do sino muda
  useEffect(() => {
    let ativo = true
    Promise.all([listarAlertas(), listarAVencer()])
      .then(([dados, prazos]) => { if (ativo) { setAlertas(dados); setAVencer(prazos); setErro('') } })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar os alertas.')))
    return () => { ativo = false }
  }, [versao, stock, validades])

  return (
    <div className="space-y-4">
      {usuario?.tipo === 'admin' && <AvisoCopias />}
      <Alerta>{erro}</Alerta>
      {!alertas && !erro && <Carregando />}
      {aVencer.length > 0 && (
        <section>
          <h2 className="mb-3 font-bold text-gray-900">{t('A acabar o prazo')}</h2>
          <ul className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
            {aVencer.map((v) => (
              <li key={v.id}>
                <Cartao className="flex flex-wrap items-center gap-4">
                  <Foto imagem={v.imagem} tamanho={56} />
                  <div className="flex-1 min-w-32">
                    <p className="font-bold text-gray-900 break-words">{v.nome}</p>
                    <p className="mb-1.5 text-sm text-gray-700">{formatarDia(v.validade)}, {contar(v.restam, '{n} unidade', '{n} unidades')}</p>
                    <EtiquetaPrazo dias={v.dias} />
                  </div>
                  <Botao variante="claro" onClick={() => setARepor({ ...v, id: v.produto_id })} aria-label={t('Ver {nome}', { nome: v.nome })}>{t('Ver')}</Botao>
                </Cartao>
              </li>
            ))}
          </ul>
        </section>
      )}
      {aVencer.length > 0 && alertas !== null && alertas.length > 0 && <h2 className="pt-2 font-bold text-gray-900">{t('Stock baixo')}</h2>}
      {alertas?.length === 0 && <p className="text-sm text-gray-600">{t('Nenhum produto com stock baixo.')}</p>}
      <ul className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        {alertas?.map((p) => (
          <li key={p.id}>
            <Cartao className="flex flex-wrap items-center gap-4">
              <Foto imagem={p.imagem} tamanho={56} />
              <div className="flex-1 min-w-32">
                <p className="font-bold text-gray-900 break-words">{p.nome}</p>
                <p className="mb-1.5 text-sm text-gray-700">{t('Em stock: {n} (mínimo {minimo})', { n: p.estoque, minimo: p.estoque_minimo })}</p>
                {p.estoque <= 0
                  ? <Etiqueta texto="Esgotado" cor="bg-red-100 text-red-700" />
                  : <Etiqueta texto="Stock baixo" cor="bg-amber-100 text-amber-800" />}
              </div>
              {usuario?.tipo === 'admin' && <Botao onClick={() => setARepor(p)} aria-label={t('Repor {nome}', { nome: p.nome })}>{t('Repor')}</Botao>}
            </Cartao>
          </li>
        ))}
      </ul>

      <PainelLateral aberto={aRepor !== null} titulo={t('Stock')} onFechar={() => setARepor(null)}>
        {aRepor && <StockProduto produto={aRepor} podeEditar={usuario?.tipo === 'admin'} onMudou={() => { setVersao((v) => v + 1); atualizar() }} />}
      </PainelLateral>
    </div>
  )
}
