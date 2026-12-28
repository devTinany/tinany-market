import { useEffect, useState } from 'react'
import { mensagemErro } from '@/services/api'
import { pesquisarProdutos } from '@/services/produtos'
import type { FiltrosProduto, PaginaProdutos } from '@/types'

// pede outra vez a pagina quando os filtros mudam
export function useListaProdutos(pesquisa: string) {
  const [filtros, setFiltros] = useState<FiltrosProduto>({ nome: pesquisa, categoria_id: '', situacao: '', ordenar: 'nome_asc', pagina: 1 })
  const [versao, setVersao] = useState(0)
  const [dados, setDados] = useState<PaginaProdutos | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    // espera um pouco para nao pedir a cada letra
    const espera = setTimeout(async () => {
      try {
        const pagina = await pesquisarProdutos(filtros)
        if (!ativo) return
        // a ultima pagina pode ter ficado vazia
        if (pagina.produtos.length === 0 && filtros.pagina > 1) {
          setFiltros((f) => ({ ...f, pagina: Math.max(1, pagina.totalPaginas) }))
          return
        }
        setDados(pagina)
        setErro('')
      } catch (e) {
        if (ativo) setErro(mensagemErro(e, 'Não foi possível carregar os produtos.'))
      }
    }, 250)
    return () => {
      ativo = false
      clearTimeout(espera)
    }
  }, [filtros, versao])

  return { filtros, setFiltros, dados, erro, setErro, recarregar: () => setVersao((v) => v + 1) }
}
