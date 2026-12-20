'use client'

import { useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import EscolherImagem from '@/components/ui/EscolherImagem'
import Selecao from '@/components/ui/Selecao'
import { mensagemErro } from '@/services/api'
import { enviarImagem, removerImagem } from '@/services/imagens'
import { guardarProduto } from '@/services/produtos'
import type { Categoria, Fornecedor, Produto } from '@/types'

interface FormProdutoProps {
  produto: Produto | null
  categorias: Categoria[]
  fornecedores: Fornecedor[]
  onGuardado: () => void
}

export default function FormProduto({ produto, categorias, fornecedores, onGuardado }: FormProdutoProps) {
  // fica preenchido depois de criar, para nao criar duas vezes se a imagem falhar
  const [id, setId] = useState(produto?.id)
  const [form, setForm] = useState({
    nome: produto?.nome ?? '',
    codigo_barras: produto?.codigo_barras ?? '',
    preco: produto?.preco ?? '',
    preco_custo: produto?.preco_custo ?? '',
    estoque: '0',
    estoque_minimo: String(produto?.estoque_minimo ?? 5),
    categoria_id: String(produto?.categoria_id ?? ''),
    fornecedor_id: String(produto?.fornecedor_id ?? ''),
  })
  const [ficheiro, setFicheiro] = useState<File | null>(null)
  const [imagem, setImagem] = useState(produto?.imagem ?? null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  const mudar = (campo: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [campo]: e.target.value })

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    try {
      const novoId = await guardarProduto(
        {
          nome: form.nome,
          codigo_barras: form.codigo_barras.trim() || null,
          preco: Number(form.preco),
          preco_custo: form.preco_custo === '' ? null : Number(form.preco_custo),
          estoque: id ? undefined : Number(form.estoque),
          estoque_minimo: Number(form.estoque_minimo),
          categoria_id: form.categoria_id ? Number(form.categoria_id) : null,
          fornecedor_id: form.fornecedor_id ? Number(form.fornecedor_id) : null,
        },
        id
      )
      setId(novoId)
      if (ficheiro) await enviarImagem('produtos', novoId, ficheiro)
      else if (produto?.imagem && !imagem) await removerImagem('produtos', novoId)
      onGuardado()
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível guardar o produto.'))
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <EscolherImagem atual={imagem} ficheiro={ficheiro} onEscolher={setFicheiro} onRemover={() => setImagem(null)} onErro={setErro} />
      <Campo rotulo="Nome" value={form.nome} onChange={mudar('nome')} maxLength={150} required />
      {/* o Enter do leitor nao deve guardar o produto a meio */}
      <Campo
        rotulo="Código de barras (opcional)"
        placeholder="Lê com o leitor ou escreve"
        value={form.codigo_barras}
        onChange={mudar('codigo_barras')}
        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}
        maxLength={30}
        autoComplete="off"
      />
      <div className="grid grid-cols-2 gap-4">
        <Campo rotulo="Preço de venda (Kz)" type="number" min="0.01" max="99999999" step="0.01" value={form.preco} onChange={mudar('preco')} required />
        <Campo rotulo="Preço de custo (Kz)" type="number" min="0" max="99999999" step="0.01" value={form.preco_custo} onChange={mudar('preco_custo')} />
        {!produto && <Campo rotulo="Stock inicial" type="number" min="0" step="1" value={form.estoque} onChange={mudar('estoque')} disabled={Boolean(id)} required />}
        <Campo rotulo="Stock mínimo" type="number" min="0" step="1" value={form.estoque_minimo} onChange={mudar('estoque_minimo')} required />
        <Selecao
          rotulo="Categoria"
          value={form.categoria_id}
          onChange={mudar('categoria_id')}
          opcoes={[{ valor: '', texto: 'Sem categoria' }, ...categorias.map((c) => ({ valor: c.id, texto: c.nome }))]}
        />
        <Selecao
          rotulo="Fornecedor"
          value={form.fornecedor_id}
          onChange={mudar('fornecedor_id')}
          opcoes={[{ valor: '', texto: 'Sem fornecedor' }, ...fornecedores.map((f) => ({ valor: f.id, texto: f.nome }))]}
        />
      </div>
      <Alerta>{erro}</Alerta>
      <Botao type="submit" disabled={ocupado} className="w-full">{ocupado ? 'A guardar...' : 'Guardar'}</Botao>
    </form>
  )
}
