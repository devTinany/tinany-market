'use client'

import { useEffect, useState } from 'react'
import VistaStock from '@/components/relatorios/VistaStock'
import VistaVendas from '@/components/relatorios/VistaVendas'
import Alerta from '@/components/ui/Alerta'
import CabecalhoPagina from '@/components/ui/CabecalhoPagina'
import Carregando from '@/components/ui/Carregando'
import Separadores from '@/components/ui/Separadores'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { minhasPermissoes } from '@/services/auth'

const separadores = ['Vendas', 'Stock'] as const

export default function RelatoriosPage() {
  const [separador, setSeparador] = useState<(typeof separadores)[number]>('Vendas')
  const [podeVer, setPodeVer] = useState<boolean | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    let ativo = true
    minhasPermissoes()
      .then((p) => ativo && setPodeVer(p.includes('relatorios.ver')))
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar a página.')))
    return () => { ativo = false }
  }, [])

  return (
    <div className="px-4 pb-4 md:p-6">
      <CabecalhoPagina titulo={t('Relatórios')} caminho={[t('Relatórios'), t(separador)]} voltar="/dashboard" />
      <div className="space-y-6">
        <Alerta>{erro}</Alerta>
        {podeVer === null && !erro && <Carregando />}
        {podeVer === false && <p className="text-sm text-gray-700">{t('Só o gerente e o admin podem ver os relatórios.')}</p>}
        {podeVer && (
          <>
            <Separadores itens={separadores} ativo={separador} onMudar={setSeparador} />
            {separador === 'Vendas' ? <VistaVendas /> : <VistaStock />}
          </>
        )}
      </div>
    </div>
  )
}
