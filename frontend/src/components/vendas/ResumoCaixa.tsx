import Tabela from '@/components/ui/Tabela'
import { formatarData, formatarKz } from '@/lib/formatos'
import { t, traduzirServidor } from '@/lib/idioma'
import type { DetalheCaixa } from '@/types'

// numeros e movimentos de um caixa
export default function ResumoCaixa({ caixa }: { caixa: DetalheCaixa }) {
  const { resumo } = caixa
  const numeros: [string, number][] = [
    ['Valor inicial', resumo.valor_inicial],
    ['Entradas', resumo.total_entradas],
    ['Saídas', resumo.total_saidas],
    ['Saldo esperado', resumo.saldo_esperado],
  ]
  if (resumo.valor_final !== null && resumo.diferenca !== null) {
    numeros.push(['Valor contado', resumo.valor_final], ['Diferença', resumo.diferenca])
  }

  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-4">
        {numeros.map(([nome, valor]) => (
          <div key={nome}>
            <dt className="text-xs text-gray-600">{t(nome)}</dt>
            <dd className={`font-bold ${nome === 'Diferença' && valor < 0 ? 'text-red-600' : 'text-gray-900'}`}>{formatarKz(valor)}</dd>
          </div>
        ))}
      </dl>
      {caixa.observacoes && <p className="text-sm text-gray-700">{caixa.observacoes}</p>}
      <Tabela
        linhas={caixa.movimentos}
        chave={(m) => m.id}
        vazio={t('Ainda não há movimentos')}
        movel={(m) => ({
          titulo: (m.descricao && (traduzirServidor(m.descricao) ?? m.descricao)) || (m.tipo === 'entrada' ? t('Entrada') : t('Saída')),
          nota: formatarData(m.criado_em),
          valor: <span className={m.tipo === 'saida' ? 'text-red-600' : ''}>{m.tipo === 'saida' && '- '}{formatarKz(m.valor)}</span>,
        })}
        colunas={[
          { titulo: t('Movimento'), mostrar: (m) => <><span className="font-semibold">{(m.descricao && (traduzirServidor(m.descricao) ?? m.descricao)) || (m.tipo === 'entrada' ? t('Entrada') : t('Saída'))}</span><span className="block text-xs text-gray-600">{formatarData(m.criado_em)}</span></> },
          { titulo: t('Valor'), direita: true, mostrar: (m) => <span className={`whitespace-nowrap ${m.tipo === 'saida' ? 'text-red-600' : ''}`}>{m.tipo === 'saida' && '- '}{formatarKz(m.valor)}</span> },
        ]}
      />
    </div>
  )
}
