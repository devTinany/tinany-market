'use client'

import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Cartao from '@/components/ui/Cartao'
import LigacaoWhatsApp from '@/components/ui/LigacaoWhatsApp'
import { t } from '@/lib/idioma'
import { linkWhatsApp } from '@/lib/whatsapp'
import { mensagemErro } from '@/services/api'
import { buscarLoja } from '@/services/loja'

const perguntas = [
  ['Como faço uma venda?', 'Abre o caixa em Vendas, Caixa. Depois escolhe a categoria, toca nos produtos, abre o carrinho e carrega em "Finalizar venda". No fim, carrega em "Cobrar".'],
  ['Como uso o leitor de código de barras?', 'Primeiro guarda o código em Produtos, Editar. Depois, em Vendas, basta ler o código: o produto entra logo no carrinho. Também podes escrever o código na pesquisa e carregar em Enter.'],
  ['Porque não consigo cobrar?', 'Só se cobra com o teu caixa aberto. Se estiver fechado, abre-o em Vendas, Caixa. Se faltar um método de pagamento, pode estar desligado nas configurações da loja.'],
  ['Como anulo uma venda?', 'Em Vendas, Faturas, escolhe a venda e carrega em "Cancelar venda". Os produtos voltam ao stock. Só o gerente e o admin podem cancelar.'],
  ['E se o cliente devolver só um produto?', 'Abre a venda em Faturas e carrega em "Devolver produtos". Escolhe a quantidade e o motivo. O sistema diz quanto dar ao cliente e põe o produto de volta no stock.'],
  ['Posso vender sem internet?', 'Sim, se já tiveres aberto as Vendas neste aparelho com internet e o teu caixa estiver aberto. As vendas ficam guardadas e são enviadas sozinhas quando a internet voltar. Não limpes os dados do navegador antes disso.'],
  ['Como ponho a data de validade?', 'Ao criar o produto ou ao dar entrada de stock. Para o que já está na loja, abre o Stock do produto e escolhe "Marcar validade". Sete dias antes de acabar aparece nos Alertas.'],
  ['Como dou entrada de stock?', 'O admin pode fazê-lo em Produtos, ou em Notificações, Alertas, com o botão "Repor".'],
  ['Porque é que o sino está vermelho?', 'Há produtos com stock baixo, esgotados ou a acabar o prazo, ou mensagens por ler, da equipa ou do WhatsApp. Abre Notificações para veres quais.'],
  ['Como falo com os colegas?', 'Em Notificações, Mensagens. Escolhe uma equipa, ou carrega em "Nova conversa" para falares só com uma pessoa.'],
  ['Como guardo uma encomenda?', 'Põe os produtos no carrinho e escolhe "Guardar como encomenda". O stock só baixa quando a entregares.'],
  ['Porque o dashboard mostra só as minhas vendas?', 'O gerente e o admin veem a loja toda. As outras contas veem apenas o que venderam.'],
  ['Esqueci-me da senha. E agora?', 'Na entrada, carrega em "Esqueceste a tua palavra-passe?". Escreve o código de 6 números que chega ao teu email e escolhe a senha nova. Se não receberes o email, pede ao administrador uma senha nova.'],
]

export default function SuportePage() {
  const [telefone, setTelefone] = useState<string | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    buscarLoja()
      .then((loja) => ativo && setTelefone(loja.suporte))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar o contacto.')))
    return () => { ativo = false }
  }, [])

  return (
    <div className="px-4 pb-4 md:p-6">
      <CabecalhoPagina titulo={t('Suporte')} caminho={[t('Suporte')]} voltar="/dashboard" />
      <div className="grid items-start gap-6 lg:grid-cols-3 [&>*]:min-w-0">
        <section className="space-y-3 lg:col-span-2">
          <h2 className="font-bold text-gray-900">{t('Perguntas frequentes')}</h2>
          {perguntas.map(([pergunta, resposta]) => (
            <details key={pergunta} className="group bg-cizento caixa-movel sem-margem rounded-2xl">
              <summary className="flex items-center justify-between gap-4 p-5 text-sm font-semibold text-gray-900 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                {t(pergunta)}
                <ChevronDown size={18} className="transition-transform shrink-0 group-open:rotate-180" />
              </summary>
              <p className="px-5 pb-5 text-sm text-gray-700">{t(resposta)}</p>
            </details>
          ))}
        </section>
        <Cartao className="space-y-4">
          <h2 className="font-bold text-gray-900">{t('Falar com alguém')}</h2>
          <Alerta>{erro}</Alerta>
          {telefone !== null && (linkWhatsApp(telefone) ? (
            <>
              <p className="text-sm text-gray-700">{t('Não encontraste a resposta? Escreve para {telefone}.', { telefone })}</p>
              <LigacaoWhatsApp telefone={telefone} texto={t('Olá, preciso de ajuda com a Tinany Market.')} className="w-full">{t('Pedir ajuda')}</LigacaoWhatsApp>
            </>
          ) : (
            <p className="text-sm text-gray-700">{t('O administrador ainda não indicou um contacto. Pode fazê-lo em Configurações de Checkout.')}</p>
          ))}
        </Cartao>
      </div>
    </div>
  )
}
