'use client'

import { useCallback, useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Campo from '@/components/ui/Campo'
import { useVendas } from '@/context/vendas'
import { t } from '@/lib/idioma'
import { useLeitor } from '@/lib/leitor'
import { mensagemErro } from '@/services/api'
import LerCamera from './LerCamera'

interface PesquisaVendaProps {
  rotulo: string
  valor: string
  onMudar: (valor: string) => void
}

// escreve-se o nome, ou le-se o codigo e o produto entra logo no carrinho
export default function PesquisaVenda({ rotulo, valor, onMudar }: PesquisaVendaProps) {
  const { lerCodigo, pode } = useVendas()
  const [adicionado, setAdicionado] = useState('')
  const [erro, setErro] = useState('')
  const podeVender = pode('vendas.criar')

  const ler = useCallback(async (codigo: string) => {
    if (!podeVender) return false
    setErro('')
    setAdicionado('')
    try {
      setAdicionado(await lerCodigo(codigo))
      return true
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível adicionar o produto.'))
      return false
    }
  }, [podeVender, lerCodigo])

  // com o cursor fora dos campos o leitor funciona na mesma
  useLeitor(ler)

  useEffect(() => {
    if (!adicionado) return
    const espera = setTimeout(() => setAdicionado(''), 4000)
    return () => clearTimeout(espera)
  }, [adicionado])

  async function aoCarregar(e: React.KeyboardEvent<HTMLInputElement>) {
    const codigo = e.currentTarget.value.trim()
    // sem algarismos e um nome, nao um codigo
    if (e.key !== 'Enter' || !/^(?=.*\d)[A-Za-z0-9-]{4,30}$/.test(codigo)) return
    e.preventDefault()
    if (await ler(codigo)) onMudar('')
  }

  return (
    <div className="space-y-3 md:max-w-md">
      <div className="flex gap-2 *:first:flex-1 *:first:min-w-0">
      <Campo
        rotulo={rotulo}
        type="search"
        placeholder={t('Nome ou código de barras')}
        value={valor}
        onChange={(e) => { onMudar(e.target.value); setErro('') }}
        onKeyDown={aoCarregar}
      />
      {podeVender && <LerCamera aoLer={ler} />}
      </div>
      {adicionado && <p role="status" className="px-4 py-3 text-sm text-green-800 bg-green-100 rounded-lg">{adicionado} {t('no carrinho.')}</p>}
      <Alerta>{erro}</Alerta>
    </div>
  )
}
