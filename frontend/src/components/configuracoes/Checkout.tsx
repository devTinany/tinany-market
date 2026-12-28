'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Interruptor from '@/components/ui/Interruptor'
import Selecao from '@/components/ui/Selecao'
import { useGuardar } from '@/lib/guardar'
import { t } from '@/lib/idioma'
import { taxasIva } from '@/lib/iva'
import { nomeMetodo, nomesMetodo } from '@/lib/vendas'
import { mensagemErro } from '@/services/api'
import { buscarLoja, guardarLoja } from '@/services/loja'
import type { Loja, Metodo } from '@/types'
import { BotaoGuardar, Escolha, Seccao } from './Seccao'

const metodos = Object.keys(nomesMetodo) as Metodo[]

export default function Checkout() {
  const [loja, setLoja] = useState<Loja | null>(null)
  const { setErro, mudou, guardar, ...estado } = useGuardar()

  useEffect(() => {
    let ativo = true
    buscarLoja()
      .then((l) => ativo && setLoja(l))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar os dados da loja.')))
    return () => { ativo = false }
  }, [setErro])

  if (!loja) return estado.erro ? <Alerta>{estado.erro}</Alerta> : <Carregando />

  function mudar(dados: Partial<Loja>) {
    if (!loja) return
    mudou()
    setLoja({ ...loja, ...dados })
  }

  const campo = (nome: 'nome' | 'endereco' | 'telefone' | 'nif' | 'slogan' | 'suporte') => ({
    value: loja[nome],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => mudar({ [nome]: e.target.value }),
  })
  const trocar = (metodo: Metodo, ligado: boolean) =>
    mudar({ metodos: ligado ? [...loja.metodos, metodo] : loja.metodos.filter((m) => m !== metodo) })

  return (
    <Seccao titulo={t('Configurações de Checkout')} texto={t('Vale para toda a loja. Só o administrador pode mudar.')}>
      <form onSubmit={(e) => { e.preventDefault(); guardar(async () => setLoja(await guardarLoja(loja))) }} className="caixa-movel entra p-6 space-y-6 bg-white rounded-xl">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">{t('Métodos de pagamento')}</h3>
          <ul className="divide-y divide-gray-200">
            {metodos.map((metodo) => (
              <li key={metodo} className="flex items-center justify-between gap-4 py-3">
                <span className="text-sm text-gray-900">{nomeMetodo(metodo)}</span>
                <Interruptor ligado={loja.metodos.includes(metodo)} onMudar={(v) => trocar(metodo, v)} rotulo={nomeMetodo(metodo)} />
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">{t('Dados que saem no recibo')}</h3>
          <Campo rotulo={t('Nome da loja')} {...campo('nome')} maxLength={100} required />
          <Campo rotulo={t('Morada')} {...campo('endereco')} maxLength={150} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo={t('Telefone')} type="tel" {...campo('telefone')} maxLength={30} />
            <Campo rotulo={t('NIF')} {...campo('nif')} maxLength={20} />
          </div>
          <Campo rotulo={t('Frase')} {...campo('slogan')} maxLength={100} />
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-900">{t('IVA')}</h3>
              <p className="text-xs text-gray-600">{t('Os preços de venda já incluem o IVA. O recibo mostra quanto é.')}</p>
            </div>
            <span className="shrink-0"><Interruptor ligado={loja.iva_ligado} onMudar={(iva_ligado) => mudar({ iva_ligado })} rotulo={t('A loja cobra IVA')} /></span>
          </div>
          {loja.iva_ligado && (
            <div>
              <Selecao rotulo={t('Taxa da loja')} value={loja.iva} onChange={(e) => mudar({ iva: Number(e.target.value) })} opcoes={taxasIva()} />
              <p className="mt-1 text-xs text-gray-600">{t('Vale para todos os produtos, menos os que tiverem outra taxa na ficha. As vendas já feitas não mudam.')}</p>
            </div>
          )}
        </div>
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">{t('Impressora de recibos')}</h3>
          <Escolha
            titulo={t('Largura do papel')}
            valor={loja.papel === 58 ? '58' : '80'}
            onMudar={(v) => mudar({ papel: v === '58' ? 58 : 80 })}
            opcoes={[{ valor: '80', texto: '80 mm' }, { valor: '58', texto: '58 mm' }]}
          />
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-gray-900">{t('Imprimir o recibo logo depois de cobrar')}</p>
            <span className="shrink-0"><Interruptor ligado={loja.imprimir_sozinho} onMudar={(imprimir_sozinho) => mudar({ imprimir_sozinho })} rotulo={t('Imprimir o recibo logo depois de cobrar')} /></span>
          </div>
        </div>
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">{t('Suporte')}</h3>
          <Campo rotulo={t('WhatsApp para os funcionários pedirem ajuda')} type="tel" {...campo('suporte')} maxLength={30} />
        </div>
        <BotaoGuardar {...estado} />
      </form>
    </Seccao>
  )
}
