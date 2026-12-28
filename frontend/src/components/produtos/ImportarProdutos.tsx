'use client'

import { useState } from 'react'
import { FileSpreadsheet } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import { descarregar, escreverExcel, lerFolha } from '@/lib/excel'
import { lerProdutos, titulos, type LinhaLida } from '@/lib/folhaProdutos'
import { contar, t, traduzirServidor } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { importarProdutos } from '@/services/produtos'

type Estado = 'novo' | 'mudar' | 'igual' | 'erro'
interface Resultado { linha: number; nome: string; estado: Estado; mensagem?: string }

const POR_VEZ = 100
const MAXIMO = 5000

// a mesma linha duas vezes no ficheiro e quase sempre engano
function repetidas(linhas: LinhaLida[]) {
  const vistas = new Map<string, number>()
  const mas = new Map<number, number>()
  for (const { linha, dados } of linhas) {
    const chave = dados.codigo_barras ? `c:${dados.codigo_barras}` : `n:${String(dados.nome).toLowerCase()}`
    const outra = vistas.get(chave)
    if (outra) mas.set(linha, outra)
    else vistas.set(chave, linha)
  }
  return mas
}

export default function ImportarProdutos({ onImportado }: { onImportado: () => void }) {
  const [nome, setNome] = useState('')
  const [linhas, setLinhas] = useState<LinhaLida[]>([])
  const [resultado, setResultado] = useState<Resultado[] | null>(null)
  const [feito, setFeito] = useState(false)
  const [progresso, setProgresso] = useState('')
  const [erro, setErro] = useState('')

  async function enviar(lidas: LinhaLida[], experimentar: boolean) {
    const mas = repetidas(lidas)
    const boas = lidas.filter((l) => !mas.has(l.linha))
    const tudo: Resultado[] = lidas.filter((l) => mas.has(l.linha))
      .map((l) => ({ linha: l.linha, nome: l.dados.nome, estado: 'erro', mensagem: t('repetido, já está na linha {n}', { n: mas.get(l.linha) ?? 0 }) }))
    for (let i = 0; i < boas.length; i += POR_VEZ) {
      setProgresso(t(experimentar ? 'A verificar {n} de {total}...' : 'A importar {n} de {total}...', { n: Math.min(i + POR_VEZ, boas.length), total: boas.length }))
      const parte = boas.slice(i, i + POR_VEZ)
      const respostas = await importarProdutos(parte.map((l) => l.dados), experimentar)
      tudo.push(...respostas.map((r, j) => ({ ...r, linha: parte[j].linha, nome: parte[j].dados.nome, mensagem: traduzirServidor(r.mensagem) ?? r.mensagem })))
    }
    return tudo.sort((a, b) => a.linha - b.linha)
  }

  async function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const ficheiro = e.target.files?.[0]
    // para se poder escolher outra vez o mesmo ficheiro depois de o corrigir
    e.target.value = ''
    if (!ficheiro) return
    setErro('')
    setResultado(null)
    setFeito(false)
    setNome(ficheiro.name)
    if (ficheiro.size > 5 * 1024 * 1024) return setErro(t('O ficheiro tem mais de 5 MB.'))
    setProgresso(t('A ler o ficheiro...'))
    try {
      const lidas = await lerFolha(ficheiro).then(lerProdutos).catch(() => null)
      if (!lidas) return setErro(t('Não encontrei as colunas "Nome" e "Preço de venda". Usa o modelo, ou um ficheiro .xlsx ou .csv com essas colunas.'))
      if (lidas.length === 0) return setErro(t('O ficheiro não tem produtos.'))
      if (lidas.length > MAXIMO) return setErro(t('O ficheiro tem mais de {n} produtos. Divide-o em dois.', { n: MAXIMO }))
      setLinhas(lidas)
      setResultado(await enviar(lidas, true))
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível ler o ficheiro.'))
    } finally {
      setProgresso('')
    }
  }

  async function importar() {
    setErro('')
    try {
      setResultado(await enviar(linhas, false))
      setFeito(true)
    } catch (e) {
      setErro(mensagemErro(e, 'A importação ficou a meio. Podes repetir: o que já entrou não entra outra vez.'))
    } finally {
      setProgresso('')
      onImportado()
    }
  }

  const quantos = (estado: Estado) => resultado?.filter((r) => r.estado === estado).length ?? 0
  const [novos, mudam, iguais, maus] = [quantos('novo'), quantos('mudar'), quantos('igual'), quantos('erro')]
  const resumo: [string, number][] = [
    [feito ? t('Criados') : t('Produtos novos'), novos],
    [feito ? t('Mudados') : t('Vão mudar'), mudam],
    [t('Já estavam iguais'), iguais],
    [t('Com erro, ficam de fora'), maus],
  ]

  return (
    <div className="space-y-4">
      {!resultado && (
        <div className="space-y-2 text-sm text-gray-700">
          <p>{t('Escolhe um ficheiro do Excel com uma linha por produto. O "Nome" e o "Preço de venda" são obrigatórios.')}</p>
          <p>{t('Se o produto já existir (mesmo código de barras ou mesmo nome), os dados dele mudam, mas o stock fica como está.')}</p>
          <button type="button" onClick={() => descarregar(escreverExcel(titulos(true), [], t('Produtos')), 'modelo-produtos.xlsx')} className="font-semibold text-dourado hover:underline">{t('Descarregar um modelo vazio')}</button>
        </div>
      )}

      <label className={`flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-gray-900 rounded-lg cursor-pointer bg-cizento hover:bg-cizento-escuro focus-within:ring-2 focus-within:ring-dour ${progresso ? 'opacity-50 pointer-events-none' : ''}`}>
        <FileSpreadsheet size={18} className="shrink-0" aria-hidden /> <span className="min-w-0 truncate">{nome || t('Escolher ficheiro')}</span>
        <input type="file" accept=".xlsx,.csv" onChange={escolher} disabled={progresso !== ''} className="sr-only" />
      </label>

      {progresso && <p role="status" className="text-sm text-gray-700">{progresso}</p>}
      <Alerta>{erro}</Alerta>

      {resultado && (
        <>
          {feito && <p role="status" className="px-4 py-3 text-sm text-green-800 bg-green-100 rounded-lg">{t('Importação terminada.')}</p>}
          <dl className="divide-y divide-gray-300">
            {resumo.filter(([, n]) => n > 0).map(([titulo, n]) => (
              <div key={titulo} className="flex justify-between py-2.5 text-sm text-gray-900"><dt>{titulo}</dt><dd className="font-bold">{n}</dd></div>
            ))}
          </dl>
          {maus > 0 && (
            <ul className="overflow-y-auto text-sm text-gray-900 divide-y divide-gray-300 max-h-52">
              {resultado.filter((r) => r.estado === 'erro').map((r) => (
                <li key={r.linha} className="py-2 break-words"><strong>{t('Linha {n}', { n: r.linha })}</strong>{r.nome && ` (${r.nome})`}: {r.mensagem}</li>
              ))}
            </ul>
          )}
          {!feito && novos + mudam > 0 && (
            <Botao onClick={importar} disabled={progresso !== ''} className="w-full">{contar(novos + mudam, 'Importar {n} produto', 'Importar {n} produtos')}</Botao>
          )}
          {!feito && novos + mudam === 0 && maus === 0 && <p className="text-sm text-gray-700">{t('Não há nada para mudar.')}</p>}
        </>
      )}
    </div>
  )
}
