'use client'

import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import Carregando from '@/components/ui/Carregando'
import Tabela from '@/components/ui/Tabela'
import { formatarData } from '@/lib/formatos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { descarregarCopia, fazerCopia, verCopias } from '@/services/copias'
import type { EstadoCopias } from '@/types'
import { Seccao } from './Seccao'

const tamanho = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

export default function Copias() {
  const [dados, setDados] = useState<EstadoCopias | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [feita, setFeita] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    verCopias()
      .then((d) => ativo && setDados(d))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível ver as cópias de segurança.')))
    return () => { ativo = false }
  }, [])

  async function copiar() {
    setErro('')
    setFeita(false)
    setOcupado(true)
    try {
      setDados(await fazerCopia())
      setFeita(true)
    } catch (e) {
      setErro(mensagemErro(e, 'Não foi possível fazer a cópia de segurança.'))
    } finally {
      setOcupado(false)
    }
  }

  async function descarregar(nome: string) {
    try {
      await descarregarCopia(nome)
      setErro('')
    } catch {
      setErro(t('Não foi possível descarregar a cópia.'))
    }
  }

  return (
    <Seccao titulo={t('Cópias de segurança')} texto={t('São feitas sozinhas de 6 em 6 horas, enquanto o sistema estiver ligado.')}>
      <Alerta>{erro}</Alerta>
      {!dados && !erro && <Carregando />}
      {dados && (
        <div className="caixa-movel entra p-6 space-y-5 bg-white rounded-xl">
          {dados.falhou && <Alerta>{t('A última cópia automática falhou.')}</Alerta>}
          {dados.extra_falhou && <Alerta>{t('A última cópia não chegou à segunda pasta. Vê se o disco ou a pen está ligada.')}</Alerta>}
          {feita && <p role="status" className="px-4 py-3 text-sm text-green-800 bg-green-100 rounded-lg">{t('Cópia de segurança feita.')}</p>}
          <div className="space-y-1 text-sm text-gray-700 break-words">
            <p>{t('Guardadas em: {pasta}', { pasta: dados.pasta })}</p>
            {dados.extra && <p>{t('Segunda pasta: {pasta}', { pasta: dados.extra })}</p>}
          </div>
          {!dados.extra && (
            <p className="px-4 py-3 text-sm rounded-lg bg-amber-100 text-amber-900">
              {t('As cópias estão no mesmo computador que a loja. Descarrega uma de vez em quando para uma pen: se o computador avariar, é essa que te salva.')}
            </p>
          )}
          <Botao onClick={copiar} disabled={ocupado}>{ocupado ? t('A copiar...') : t('Fazer cópia agora')}</Botao>
          <Tabela
            linhas={dados.copias}
            chave={(c) => c.nome}
            vazio={t('Ainda não há cópias')}
            movel={(c) => ({
              titulo: formatarData(c.feita_em),
              nota: tamanho(c.tamanho),
              porBaixo: <button type="button" onClick={() => descarregar(c.nome)} aria-label={t('Descarregar {nome}', { nome: formatarData(c.feita_em) })} className="p-3 text-gray-900 rounded-lg bg-cizento"><Download size={18} /></button>,
            })}
            colunas={[
              { titulo: t('Data'), mostrar: (c) => <span className="font-semibold">{formatarData(c.feita_em)}</span> },
              { titulo: t('Tamanho'), direita: true, mostrar: (c) => <span className="whitespace-nowrap">{tamanho(c.tamanho)}</span> },
              {
                titulo: t('Ações'), direita: true, mostrar: (c) => (
                  <button type="button" onClick={() => descarregar(c.nome)} aria-label={t('Descarregar {nome}', { nome: formatarData(c.feita_em) })} title={t('Descarregar')} className="p-2 rounded-lg hover:bg-cizento"><Download size={16} /></button>
                ),
              },
            ]}
          />
          <p className="text-xs text-gray-600">{t('A cópia tem todos os dados da loja e dos clientes. Guarda-a num sítio seguro.')}</p>
        </div>
      )}
    </Seccao>
  )
}
