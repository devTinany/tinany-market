'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import Interruptor from '@/components/ui/Interruptor'
import { useGuardar } from '@/lib/guardar'
import { nomesMetodo } from '@/lib/vendas'
import { mensagemErro } from '@/services/api'
import { buscarLoja, guardarLoja } from '@/services/loja'
import type { Loja, Metodo } from '@/types'
import { BotaoGuardar, Seccao } from './Seccao'

const metodos = Object.entries(nomesMetodo) as [Metodo, string][]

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

  const campo = (nome: Exclude<keyof Loja, 'metodos'>) => ({
    value: loja[nome],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => mudar({ [nome]: e.target.value }),
  })
  const trocar = (metodo: Metodo, ligado: boolean) =>
    mudar({ metodos: ligado ? [...loja.metodos, metodo] : loja.metodos.filter((m) => m !== metodo) })

  return (
    <Seccao titulo="Configurações de Checkout" texto="Vale para toda a loja. Só o administrador pode mudar.">
      <form onSubmit={(e) => { e.preventDefault(); guardar(async () => setLoja(await guardarLoja(loja))) }} className="p-6 space-y-6 bg-white rounded-xl">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">Métodos de pagamento</h3>
          <ul className="divide-y divide-gray-200">
            {metodos.map(([metodo, nome]) => (
              <li key={metodo} className="flex items-center justify-between gap-4 py-3">
                <span className="text-sm text-gray-900">{nome}</span>
                <Interruptor ligado={loja.metodos.includes(metodo)} onMudar={(v) => trocar(metodo, v)} rotulo={nome} />
              </li>
            ))}
          </ul>
        </div>
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Dados que saem no recibo</h3>
          <Campo rotulo="Nome da loja" {...campo('nome')} maxLength={100} required />
          <Campo rotulo="Morada" {...campo('endereco')} maxLength={150} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Telefone" type="tel" {...campo('telefone')} maxLength={30} />
            <Campo rotulo="NIF" {...campo('nif')} maxLength={20} />
          </div>
          <Campo rotulo="Frase" {...campo('slogan')} maxLength={100} />
        </div>
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-900">Suporte</h3>
          <Campo rotulo="WhatsApp para os funcionários pedirem ajuda" type="tel" {...campo('suporte')} maxLength={30} />
        </div>
        <BotaoGuardar {...estado} />
      </form>
    </Seccao>
  )
}
