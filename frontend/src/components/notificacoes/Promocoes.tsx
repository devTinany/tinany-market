'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import AcoesLinha from '@/components/ui/AcoesLinha'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Carregando from '@/components/ui/Carregando'
import Cartao from '@/components/ui/Cartao'
import Confirmar from '@/components/ui/Confirmar'
import Etiqueta from '@/components/ui/Etiqueta'
import Interruptor from '@/components/ui/Interruptor'
import PainelLateral from '@/components/ui/PainelLateral'
import { useAuth } from '@/context/AuthContext'
import { t } from '@/lib/idioma'
import { estadosPromocao, regraPromocao } from '@/lib/promocoes'
import { formatarDia } from '@/lib/formatos'
import { mensagemErro } from '@/services/api'
import { eliminarPromocao, ligarPromocao, listarPromocoes } from '@/services/promocoes'
import type { Promocao } from '@/types'
import FormPromocao from './FormPromocao'

export default function Promocoes() {
  const { usuario } = useAuth()
  const podeEditar = usuario?.tipo === 'admin'
  const [promocoes, setPromocoes] = useState<Promocao[] | null>(null)
  const [versao, setVersao] = useState(0)
  const [form, setForm] = useState<{ aberto: boolean; promocao: Promocao | null }>({ aberto: false, promocao: null })
  const [aEliminar, setAEliminar] = useState<Promocao | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    listarPromocoes()
      .then((dados) => ativo && setPromocoes(dados))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as promoções.')))
    return () => { ativo = false }
  }, [versao])

  const atualizar = () => setVersao((v) => v + 1)
  const fechar = () => setForm({ aberto: false, promocao: null })

  async function ligar(p: Promocao, ativa: boolean) {
    setErro('')
    try {
      await ligarPromocao(p.id, ativa)
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível mudar a promoção.'))
    }
    atualizar()
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-gray-600">{t('As promoções ativas são descontadas sozinhas no carrinho. Cada produto fica com a melhor.')}</p>
        {podeEditar && <Botao onClick={() => setForm({ aberto: true, promocao: null })} className="flex items-center gap-2"><Plus size={16} /> {t('Nova promoção')}</Botao>}
      </div>
      <Alerta>{erro}</Alerta>
      {!promocoes && !erro && <Carregando />}
      {promocoes?.length === 0 && <p className="text-sm text-gray-600">{t('Ainda não há promoções.')}</p>}
      <ul className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
        {promocoes?.map((p) => (
          <li key={p.id}>
            <Cartao className="h-full space-y-3">
              <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 font-bold text-gray-900 break-words">{p.nome}</h2>
                <Etiqueta {...estadosPromocao[p.estado]} />
              </div>
              <div className="text-sm text-gray-800">
                <p className="font-semibold">{regraPromocao(p)}</p>
                {p.produto_nome && <p>{t('Produto: {nome}', { nome: p.produto_nome })}</p>}
                {p.categoria_nome && <p>{t('Categoria: {nome}', { nome: p.categoria_nome })}</p>}
                <p>{t('De {inicio} até {fim}', { inicio: formatarDia(p.data_inicio), fim: formatarDia(p.data_fim) })}</p>
                {p.descricao && <p className="mt-1 text-gray-600 break-words">{p.descricao}</p>}
              </div>
              {podeEditar && (
                <div className="flex items-center justify-between gap-3">
                  {p.estado === 'terminada'
                    ? <span className="text-xs text-gray-600">{t('Muda a data de fim para voltar a usar')}</span>
                    : <Interruptor ligado={Boolean(p.ativa)} onMudar={(ativa) => ligar(p, ativa)} rotulo={t('Ligar {nome}', { nome: p.nome })} />}
                  <div className="flex gap-1">
                    <AcoesLinha nome={p.nome} onEditar={() => setForm({ aberto: true, promocao: p })} onEliminar={() => setAEliminar(p)} />
                  </div>
                </div>
              )}
            </Cartao>
          </li>
        ))}
      </ul>

      <PainelLateral aberto={form.aberto} titulo={form.promocao ? t('Editar promoção') : t('Nova promoção')} onFechar={fechar}>
        {form.aberto && <FormPromocao promocao={form.promocao} onGuardada={() => { fechar(); atualizar() }} />}
      </PainelLateral>
      <Confirmar
        aberto={aEliminar !== null}
        titulo={t('Eliminar promoção')}
        texto={t('Eliminar "{nome}"? As vendas já feitas não mudam.', { nome: aEliminar?.nome ?? '' })}
        onConfirmar={async () => { if (aEliminar) { await eliminarPromocao(aEliminar.id); atualizar() } }}
        onFechar={() => setAEliminar(null)}
      />
    </div>
  )
}
