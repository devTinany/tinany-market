'use client'

import { useState } from 'react'
import AcoesLinha from '@/components/ui/AcoesLinha'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import BotaoNovo from '@/components/ui/BotaoNovo'
import Campo from '@/components/ui/Campo'
import Cartao from '@/components/ui/Cartao'
import Confirmar from '@/components/ui/Confirmar'
import EscolherImagem from '@/components/ui/EscolherImagem'
import Foto from '@/components/ui/Foto'
import Modal from '@/components/ui/Modal'
import { contar, t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { eliminarCategoria, guardarCategoria } from '@/services/categorias'
import { enviarImagem, removerImagem } from '@/services/imagens'
import type { Categoria } from '@/types'

function FormCategoria({ categoria, onGuardado }: { categoria: Categoria | null; onGuardado: () => void }) {
  const [id, setId] = useState(categoria?.id)
  const [nome, setNome] = useState(categoria?.nome ?? '')
  const [descricao, setDescricao] = useState(categoria?.descricao ?? '')
  const [ficheiro, setFicheiro] = useState<File | null>(null)
  const [imagem, setImagem] = useState(categoria?.imagem ?? null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    try {
      const novoId = await guardarCategoria({ nome, descricao }, id)
      setId(novoId)
      if (ficheiro) await enviarImagem('categorias', novoId, ficheiro)
      else if (categoria?.imagem && !imagem) await removerImagem('categorias', novoId)
      onGuardado()
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível guardar a categoria.'))
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <EscolherImagem atual={imagem} ficheiro={ficheiro} onEscolher={setFicheiro} onRemover={() => setImagem(null)} onErro={setErro} />
      <Campo rotulo={t('Nome')} value={nome} onChange={(e) => setNome(e.target.value)} maxLength={100} required />
      <Campo rotulo={t('Descrição (opcional)')} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
      <Alerta>{erro}</Alerta>
      <Botao type="submit" disabled={ocupado} className="w-full">{ocupado ? t('A guardar...') : t('Guardar')}</Botao>
    </form>
  )
}

interface ListaCategoriasProps {
  categorias: Categoria[]
  podeEditar: boolean
  onMudou: () => void
}

export default function ListaCategorias({ categorias, podeEditar, onMudou }: ListaCategoriasProps) {
  const [form, setForm] = useState<{ aberto: boolean; categoria: Categoria | null }>({ aberto: false, categoria: null })
  const [aEliminar, setAEliminar] = useState<Categoria | null>(null)

  return (
    <section className="space-y-4">
      {podeEditar && (
        <BotaoNovo onClick={() => setForm({ aberto: true, categoria: null })}>{t('Nova categoria')}</BotaoNovo>
      )}

      <div className="grid max-md:grid-cols-2 max-md:gap-2.5 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categorias.map((c) => (
          <Cartao key={c.id} className="flex flex-col items-center text-center">
            <Foto imagem={c.imagem} tamanho={96} />
            <h3 className="mt-3 font-semibold text-gray-900">{c.nome}</h3>
            <p className="text-sm text-gray-600">{contar(c.total_produtos, '{n} produto', '{n} produtos')}</p>
            {podeEditar && (
              <div className="flex gap-1 mt-2">
                <AcoesLinha nome={c.nome} onEditar={() => setForm({ aberto: true, categoria: c })} onEliminar={() => setAEliminar(c)} />
              </div>
            )}
          </Cartao>
        ))}
      </div>

      <Modal aberto={form.aberto} titulo={form.categoria ? t('Editar categoria') : t('Nova categoria')} onFechar={() => setForm({ aberto: false, categoria: null })}>
        <FormCategoria categoria={form.categoria} onGuardado={() => { setForm({ aberto: false, categoria: null }); onMudou() }} />
      </Modal>
      <Confirmar
        aberto={aEliminar !== null}
        titulo={t('Eliminar categoria')}
        texto={t('Eliminar "{nome}"? As promoções desta categoria também são apagadas.', { nome: aEliminar?.nome ?? '' })}
        onConfirmar={async () => { if (aEliminar) { await eliminarCategoria(aEliminar.id); onMudou() } }}
        onFechar={() => setAEliminar(null)}
      />
    </section>
  )
}
