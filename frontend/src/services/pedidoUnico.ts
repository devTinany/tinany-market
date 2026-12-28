import axios from 'axios'

// pedidos que nao se podem repetir (fechar venda, pagar): cada um leva uma chave
// se a internet falhar e a pessoa carregar outra vez, vai a mesma chave e o servidor nao grava duas vezes
const pendentes = new Map<string, { chave: string; dados: string; desde: number }>()

// so se repete a chave pouco depois da falha; mais tarde ja e outra venda
const validade = 2 * 60 * 1000

// funciona tambem em http na rede da loja, onde o crypto.randomUUID nao existe
export function novaChave() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

// a chave de um pedido que ficou sem resposta, para outro tomar conta dele
export function tirarPendente(operacao: string) {
  const chave = pendentes.get(operacao)?.chave ?? null
  pendentes.delete(operacao)
  return chave
}

const semResposta = (erro: unknown) => axios.isAxiosError(erro) && !erro.response
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms))

// "dados" e o que torna o pedido igual a outro: o corpo e, numa venda, os produtos do carrinho
export async function pedidoUnico<T>(operacao: string, dados: unknown, enviar: (cabecalhos: { 'Idempotency-Key': string }) => Promise<T>) {
  const texto = JSON.stringify(dados)
  let pendente = pendentes.get(operacao)
  if (!pendente || pendente.dados !== texto || Date.now() - pendente.desde > validade) {
    pendente = { chave: novaChave(), dados: texto, desde: Date.now() }
    pendentes.set(operacao, pendente)
  }
  const cabecalhos = { 'Idempotency-Key': pendente.chave }
  try {
    let resposta: T
    try {
      resposta = await enviar(cabecalhos)
    } catch (erro) {
      // sem resposta nao se sabe se gravou: tenta uma vez, com a mesma chave, para saber
      if (!semResposta(erro)) throw erro
      await esperar(1500)
      resposta = await enviar(cabecalhos)
    }
    pendentes.delete(operacao)
    return resposta
  } catch (erro) {
    // com resposta do servidor o pedido acabou; sem resposta guarda a chave para a proxima tentativa
    if (!semResposta(erro)) pendentes.delete(operacao)
    throw erro
  }
}
