'use client'

import { useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Campo from '@/components/ui/Campo'
import Selecao from '@/components/ui/Selecao'
import { formatarKz } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { abrirCaixa, fecharCaixa, moverCaixa } from '@/services/caixa'

interface FormCaixaProps {
  acao: 'abrir' | 'fechar' | 'movimento'
  caixaId?: number
  saldo?: number
  onFeito: () => void
}

const textos = {
  abrir: { valor: 'Dinheiro no caixa ao abrir (Kz)', texto: 'Observações (opcional)', botao: 'Abrir caixa' },
  fechar: { valor: 'Dinheiro contado (Kz)', texto: 'Observações (opcional)', botao: 'Fechar caixa' },
  movimento: { valor: 'Valor (Kz)', texto: 'Descrição', botao: 'Registar movimento' },
}

export default function FormCaixa({ acao, caixaId = 0, saldo = 0, onFeito }: FormCaixaProps) {
  const [tipo, setTipo] = useState<'entrada' | 'saida'>('saida')
  const [valor, setValor] = useState('')
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const diferenca = Math.round(Number(valor) * 100 - saldo * 100) / 100

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setOcupado(true)
    try {
      if (acao === 'abrir') await abrirCaixa(Number(valor), texto)
      if (acao === 'fechar') await fecharCaixa(caixaId, Number(valor), texto)
      if (acao === 'movimento') await moverCaixa(caixaId, tipo, Number(valor), texto)
      onFeito()
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível guardar.'))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {acao === 'movimento' && (
        <Selecao rotulo={t('Tipo')} value={tipo} onChange={(e) => setTipo(e.target.value as 'entrada' | 'saida')} opcoes={[{ valor: 'saida', texto: t('Saída') }, { valor: 'entrada', texto: t('Entrada') }]} />
      )}
      <Campo rotulo={t(textos[acao].valor)} type="number" min={acao === 'movimento' ? '0.01' : '0'} step="0.01" value={valor} onChange={(e) => setValor(e.target.value)} required />
      {acao === 'fechar' && (
        <p className="text-sm text-gray-700">
          {t('Saldo esperado:')} <strong>{formatarKz(saldo)}</strong>
          {valor !== '' && diferenca !== 0 && <span className="block text-red-600">{diferenca > 0 ? t('Sobram') : t('Faltam')} {formatarKz(Math.abs(diferenca))}</span>}
        </p>
      )}
      <Campo rotulo={t(textos[acao].texto)} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={255} required={acao === 'movimento'} />
      <Alerta>{erro}</Alerta>
      <Botao type="submit" disabled={ocupado} className="w-full">{t(textos[acao].botao)}</Botao>
    </form>
  )
}
