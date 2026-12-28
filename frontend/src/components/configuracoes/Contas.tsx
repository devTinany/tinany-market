'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import AcoesLinha from '@/components/ui/AcoesLinha'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Carregando from '@/components/ui/Carregando'
import Confirmar from '@/components/ui/Confirmar'
import Etiqueta from '@/components/ui/Etiqueta'
import PainelLateral from '@/components/ui/PainelLateral'
import Tabela from '@/components/ui/Tabela'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { eliminarConta, listarContas, listarNiveis } from '@/services/usuarios'
import type { Conta, NivelAcesso } from '@/types'
import FormConta from './FormConta'
import { Seccao } from './Seccao'

export default function Contas() {
  const [contas, setContas] = useState<Conta[] | null>(null)
  const [niveis, setNiveis] = useState<NivelAcesso[]>([])
  const [versao, setVersao] = useState(0)
  const [form, setForm] = useState<{ aberto: boolean; conta: Conta | null }>({ aberto: false, conta: null })
  const [aEliminar, setAEliminar] = useState<Conta | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    Promise.all([listarContas(), listarNiveis()])
      .then(([c, n]) => {
        if (!ativo) return
        setContas(c)
        setNiveis(n)
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar os utilizadores.')))
    return () => { ativo = false }
  }, [versao])

  const atualizar = () => setVersao((v) => v + 1)
  const fechar = () => setForm({ aberto: false, conta: null })

  return (
    <Seccao titulo={t('Utilizadores')} texto={t('Cria as contas da equipa e escolhe o que cada pessoa pode fazer.')}>
      <Alerta>{erro}</Alerta>
      {!contas && !erro && <Carregando />}
      {contas && (
        <div className="caixa-movel entra p-6 space-y-5 bg-white rounded-xl">
          <Botao onClick={() => setForm({ aberto: true, conta: null })} className="flex items-center gap-2"><Plus size={16} /> {t('Novo utilizador')}</Botao>
          <Tabela
            linhas={contas}
            chave={(c) => c.id}
            movel={(c) => ({
              titulo: c.nome,
              nota: c.email,
              extra: (
                <span className="flex flex-wrap items-center gap-2">
                  <span className="capitalize">{t(c.nivel ?? '-')}</span>
                  {c.bloqueado ? <Etiqueta texto="Bloqueado" cor="bg-red-100 text-red-700" /> : <Etiqueta texto="Ativo" cor="bg-green-100 text-green-800" />}
                </span>
              ),
              porBaixo: <AcoesLinha nome={c.nome} onEditar={() => setForm({ aberto: true, conta: c })} onEliminar={() => setAEliminar(c)} />,
            })}
            colunas={[
              { titulo: t('Nome'), mostrar: (c) => <><span className="block font-semibold">{c.nome}</span><span className="text-xs text-gray-600">{c.email}</span></> },
              { titulo: t('Nível'), mostrar: (c) => <span className="capitalize">{t(c.nivel ?? '-')}</span> },
              { titulo: t('Estado'), mostrar: (c) => c.bloqueado ? <Etiqueta texto="Bloqueado" cor="bg-red-100 text-red-700" /> : <Etiqueta texto="Ativo" cor="bg-green-100 text-green-800" /> },
              { titulo: t('Ações'), direita: true, mostrar: (c) => <div className="flex justify-end gap-1"><AcoesLinha nome={c.nome} onEditar={() => setForm({ aberto: true, conta: c })} onEliminar={() => setAEliminar(c)} /></div> },
            ]}
          />
        </div>
      )}

      <PainelLateral aberto={form.aberto} titulo={form.conta ? t('Editar utilizador') : t('Novo utilizador')} onFechar={fechar}>
        {form.aberto && <FormConta conta={form.conta} niveis={niveis} onGuardada={() => { fechar(); atualizar() }} />}
      </PainelLateral>
      <Confirmar
        aberto={aEliminar !== null}
        titulo={t('Eliminar utilizador')}
        texto={t('Eliminar a conta de "{nome}"?', { nome: aEliminar?.nome ?? '' })}
        onConfirmar={async () => { if (aEliminar) { await eliminarConta(aEliminar.id); atualizar() } }}
        onFechar={() => setAEliminar(null)}
      />
    </Seccao>
  )
}
