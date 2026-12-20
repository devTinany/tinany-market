import type { ReactNode } from 'react'
import Link from 'next/link'
import { FaArrowLeft } from 'react-icons/fa'
import { t } from '@/lib/idioma'

// moldura das paginas fora da sessao
export function CaixaEntrada({ titulo, texto, children }: { titulo: string; texto: string; children: ReactNode }) {
  return (
    <main className="bg-cizento min-h-screen w-full flex flex-col justify-center items-center">
      <section className="w-full max-w-[460px] p-[10px] flex flex-col gap-3">
        <Link href="/" className="flex items-center gap-2 mb-2 text-sm text-gray-700 transition hover:text-dourado"><FaArrowLeft /> {t('Voltar ao login')}</Link>
        <h1 className="text-center text-3xl">{titulo}</h1>
        <p className="text-center text-xs text-gray-700">{texto}</p>
        {children}
      </section>
    </main>
  )
}

export function Aviso({ bom = false, children }: { bom?: boolean; children: ReactNode }) {
  if (!children) return null
  return (
    <p role={bom ? 'status' : 'alert'} className={`border px-4 py-3 rounded text-sm text-center ${bom ? 'bg-green-100 border-green-400 text-green-800' : 'bg-red-100 border-red-400 text-red-700'}`}>
      {children}
    </p>
  )
}

export const classeCampo = 'px-4 text-base font-normal w-full h-10 bg-inp border border-cizento rounded-lg placeholder:text-gray-500 focus:border-dour focus:outline-none'
export const classeBotao = 'h-10 w-full font-semibold bg-dour border-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-verde disabled:opacity-50 disabled:cursor-not-allowed'
