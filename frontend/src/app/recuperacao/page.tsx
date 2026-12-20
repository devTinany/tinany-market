'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FaArrowLeft } from 'react-icons/fa'

export default function RecuperarSenhaPage() {
  const [email, setEmail] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [erro, setErro] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')
    
    // falta ligar ao backend
    setEnviado(true)
  }

  return (
    <main className="bg-cizento min-h-screen w-full flex flex-col justify-center items-center">
      <section className="w-full max-w-[460px] p-[10px] flex flex-col gap-1.5">
        <Link href="/" className="flex items-center gap-2 text-itext mb-4 hover:text-dour transition">
          <FaArrowLeft /> Voltar ao login
        </Link>

        <h1 className="text-center text-3xl">Recuperar Senha</h1>
        <p className="text-center mb-[10px] text-xs text-itext">
          Insere o teu email para receberes um link de recuperação
        </p>

        {enviado ? (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded text-sm text-center">
            Email enviado! Verifica a tua caixa de entrada.
          </div>
        ) : (
          <>
            {erro && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-sm text-center">
                {erro}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
              <label htmlFor="email" className="flex flex-col gap-1.5">
                <input
                  className="px-4 text-base font-normal w-full h-10 bg-inp border border-cizento rounded-lg placeholder:text-itext focus:border-dour focus:outline-none"
                  type="email"
                  name="email"
                  id="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </label>

              <button
                className="h-10 w-full font-semibold bg-dour border-0 rounded-lg focus:outline-none"
                type="submit"
              >
                Enviar Link de Recuperação
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  )
}