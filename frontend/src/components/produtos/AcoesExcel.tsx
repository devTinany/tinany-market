'use client'

import { useState } from 'react'
import { Download, Upload } from 'lucide-react'
import Modal from '@/components/ui/Modal'
import { descarregar, escreverExcel } from '@/lib/excel'
import { linhasDosProdutos, titulos } from '@/lib/folhaProdutos'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { listarProdutos } from '@/services/produtos'
import ImportarProdutos from './ImportarProdutos'

interface AcoesExcelProps {
  podeEditar: boolean
  onErro: (erro: string) => void
  onImportado: () => void
}

export default function AcoesExcel({ podeEditar, onErro, onImportado }: AcoesExcelProps) {
  const [aImportar, setAImportar] = useState(false)
  const [aExportar, setAExportar] = useState(false)

  async function exportar() {
    setAExportar(true)
    try {
      const produtos = (await listarProdutos()).sort((a, b) => a.nome.localeCompare(b.nome))
      descarregar(escreverExcel(titulos(podeEditar), linhasDosProdutos(produtos, podeEditar), t('Produtos')), `produtos-${new Date().toLocaleDateString('sv')}.xlsx`)
      onErro('')
    } catch (e) {
      onErro(mensagemErro(e, 'Não foi possível exportar os produtos.'))
    } finally {
      setAExportar(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-dourado">
        {podeEditar && <button type="button" onClick={() => setAImportar(true)} className="flex items-center gap-2 py-1 hover:underline"><Upload size={16} aria-hidden /> {t('Importar do Excel')}</button>}
        <button type="button" onClick={exportar} disabled={aExportar} className="flex items-center gap-2 py-1 hover:underline disabled:opacity-50"><Download size={16} aria-hidden /> {t('Exportar para Excel')}</button>
      </div>

      <Modal aberto={aImportar} titulo={t('Importar produtos')} onFechar={() => setAImportar(false)}>
        <ImportarProdutos onImportado={onImportado} />
      </Modal>
    </>
  )
}
