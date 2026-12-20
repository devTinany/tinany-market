'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import AcoesLinha from '@/components/ui/AcoesLinha'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Cartao from '@/components/ui/Cartao'
import Confirmar from '@/components/ui/Confirmar'
import Modal from '@/components/ui/Modal'
import Tabela, { type Coluna } from '@/components/ui/Tabela'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { eliminarFornecedor, guardarFornecedor } from '@/services/fornecedores'
import type { Fornecedor } from '@/types'

function FormFornecedor({ fornecedor, onGuardado }: { fornecedor: Fornecedor | null; onGuardado: () => void }) {
  const [form, setForm] = useState({ nome: fornecedor?.nome ?? '', contacto: fornecedor?.contacto ?? '', email: fornecedor?.email ?? '' })
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    try {
      await guardarFornecedor(form, fornecedor?.id)
      onGuardado()
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível guardar o fornecedor.'))
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Campo rotulo={t('Nome')} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} maxLength={150} required />
      <Campo rotulo={t('Contacto')} type="tel" value={form.contacto} onChange={(e) => setForm({ ...form, contacto: e.target.value })} maxLength={50} />
      <Campo rotulo={t('Email')} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} maxLength={100} />
      <Alerta>{erro}</Alerta>
      <Botao type="submit" disabled={ocupado} className="w-full">{ocupado ? t('A guardar...') : t('Guardar')}</Botao>
    </form>
  )
}

interface ListaFornecedoresProps {
  fornecedores: Fornecedor[]
  podeEditar: boolean
  onMudou: () => void
}

export default function ListaFornecedores({ fornecedores, podeEditar, onMudou }: ListaFornecedoresProps) {
  const [form, setForm] = useState<{ aberto: boolean; fornecedor: Fornecedor | null }>({ aberto: false, fornecedor: null })
  const [aEliminar, setAEliminar] = useState<Fornecedor | null>(null)

  const colunas: Coluna<Fornecedor>[] = [
    { titulo: t('Nome'), mostrar: (f) => <span className="font-semibold">{f.nome}</span> },
    { titulo: t('Contacto'), mostrar: (f) => f.contacto || '-' },
    { titulo: t('Email'), mostrar: (f) => f.email || '-' },
    { titulo: t('Produtos'), direita: true, mostrar: (f) => f.total_produtos },
  ]
  if (podeEditar) {
    colunas.push({
      titulo: t('Ações'),
      direita: true,
      mostrar: (f) => (
        <div className="flex justify-end gap-1">
          <AcoesLinha nome={f.nome} onEditar={() => setForm({ aberto: true, fornecedor: f })} onEliminar={() => setAEliminar(f)} />
        </div>
      ),
    })
  }

  return (
    <section className="space-y-4">
      {podeEditar && (
        <Botao onClick={() => setForm({ aberto: true, fornecedor: null })} className="flex items-center gap-2"><Plus size={16} /> {t('Novo fornecedor')}</Botao>
      )}
      <Cartao>
        <Tabela colunas={colunas} linhas={fornecedores} chave={(f) => f.id} vazio={t('Ainda não há fornecedores')} />
      </Cartao>

      <Modal aberto={form.aberto} titulo={form.fornecedor ? t('Editar fornecedor') : t('Novo fornecedor')} onFechar={() => setForm({ aberto: false, fornecedor: null })}>
        <FormFornecedor fornecedor={form.fornecedor} onGuardado={() => { setForm({ aberto: false, fornecedor: null }); onMudou() }} />
      </Modal>
      <Confirmar
        aberto={aEliminar !== null}
        titulo={t('Eliminar fornecedor')}
        texto={t('Eliminar "{nome}"?', { nome: aEliminar?.nome ?? '' })}
        onConfirmar={async () => { if (aEliminar) { await eliminarFornecedor(aEliminar.id); onMudou() } }}
        onFechar={() => setAEliminar(null)}
      />
    </section>
  )
}
