'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Selecao from '@/components/ui/Selecao'
import { tiposPromocao } from '@/lib/promocoes'
import { mensagemErro } from '@/services/api'
import { listarCategorias } from '@/services/categorias'
import { guardarPromocao } from '@/services/promocoes'
import type { Categoria, Promocao, TipoPromocao } from '@/types'
import EscolherProduto from './EscolherProduto'

interface FormPromocaoProps {
  promocao: Promocao | null
  onGuardada: () => void
}

const hoje = () => new Date().toLocaleDateString('sv')
const texto = (valor: string | undefined) => (Number(valor) > 0 ? String(Number(valor)) : '')

export default function FormPromocao({ promocao, onGuardada }: FormPromocaoProps) {
  const [form, setForm] = useState({
    nome: promocao?.nome ?? '',
    descricao: promocao?.descricao ?? '',
    tipo: promocao?.tipo ?? ('percentual' as TipoPromocao),
    desconto: texto(promocao?.valor_desconto),
    paga: String(promocao?.quantidade_minima ?? 2),
    minimo: texto(promocao?.valor_minimo_compra),
    alvo: promocao?.categoria_id ? 'categoria' : 'produto',
    categoria: String(promocao?.categoria_id ?? ''),
    inicio: promocao?.data_inicio ?? hoje(),
    fim: promocao?.data_fim ?? '',
  })
  const [produto, setProduto] = useState(promocao?.produto_id ? { id: promocao.produto_id, nome: promocao.produto_nome ?? '' } : null)
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    let ativo = true
    listarCategorias()
      .then((c) => ativo && setCategorias(c))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar as categorias.')))
    return () => { ativo = false }
  }, [])

  const campo = (nome: keyof typeof form) => ({
    value: form[nome],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [nome]: e.target.value }),
  })

  const { tipo } = form
  const temAlvo = tipo !== 'valor_minimo'
  const porProduto = temAlvo && form.alvo === 'produto'
  const paga = Number(form.paga)

  async function guardar(e: React.FormEvent) {
    e.preventDefault()
    if (porProduto && !produto) return setErro('Escolhe o produto da promoção.')
    setErro('')
    setOcupado(true)
    try {
      await guardarPromocao({
        nome: form.nome,
        descricao: form.descricao,
        tipo,
        valor_desconto: tipo === 'quantidade' ? 0 : Number(form.desconto),
        produto_id: porProduto && produto ? produto.id : null,
        categoria_id: temAlvo && !porProduto ? Number(form.categoria) : null,
        quantidade_minima: tipo === 'quantidade' ? paga : 1,
        valor_minimo_compra: tipo === 'valor_minimo' ? Number(form.minimo) : 0,
        data_inicio: form.inicio,
        data_fim: form.fim,
      }, promocao?.id)
      onGuardada()
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível guardar a promoção.'))
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-4">
      <Campo rotulo="Nome" {...campo('nome')} maxLength={100} required />
      <Selecao rotulo="Tipo" {...campo('tipo')} opcoes={Object.entries(tiposPromocao).map(([valor, nome]) => ({ valor, texto: nome }))} />
      {tipo === 'quantidade' ? (
        <div>
          <Campo rotulo="Quantas paga" type="number" min={1} max={1000} step="1" {...campo('paga')} required />
          {paga > 0 && <p className="mt-1 text-xs text-gray-700">Leva {paga + 1}, paga {paga}</p>}
        </div>
      ) : (
        <Campo
          rotulo={tipo === 'percentual' ? 'Desconto (%)' : tipo === 'fixo' ? 'Desconto por unidade (Kz)' : 'Desconto na compra (Kz)'}
          type="number" min="0.01" max={tipo === 'percentual' ? 100 : undefined} step="0.01" {...campo('desconto')} required
        />
      )}
      {tipo === 'valor_minimo' && <Campo rotulo="Em compras a partir de (Kz)" type="number" min="0.01" step="0.01" {...campo('minimo')} required />}
      {temAlvo && <Selecao rotulo="Aplica-se a" {...campo('alvo')} opcoes={[{ valor: 'produto', texto: 'Um produto' }, { valor: 'categoria', texto: 'Uma categoria' }]} />}
      {porProduto && <EscolherProduto produto={produto} onEscolher={setProduto} />}
      {temAlvo && !porProduto && (
        <Selecao rotulo="Categoria" {...campo('categoria')} required opcoes={[{ valor: '', texto: 'Escolher' }, ...categorias.map((c) => ({ valor: c.id, texto: c.nome }))]} />
      )}
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Início" type="date" {...campo('inicio')} required />
        <Campo rotulo="Fim" type="date" min={form.inicio} {...campo('fim')} required />
      </div>
      <Campo rotulo="Descrição (opcional)" {...campo('descricao')} maxLength={500} />
      <Alerta>{erro}</Alerta>
      <Botao type="submit" disabled={ocupado} className="w-full">{ocupado ? 'A guardar...' : 'Guardar'}</Botao>
    </form>
  )
}
