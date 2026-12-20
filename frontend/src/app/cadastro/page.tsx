'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FaFacebookF } from 'react-icons/fa'
import { FcGoogle } from 'react-icons/fc'
import api from '@/services/api'
import { useAuth } from '@/context/AuthContext'

export default function CadastroPage() {
  const { login } = useAuth() 
  
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErro('')

    if (senha !== confirmarSenha) {
      setErro('As senhas não coincidem')
      return
    }

    if (senha.length < 6) {
      setErro('A senha deve ter pelo menos 6 caracteres')
      return
    }

    setCarregando(true)

    try {
      // criar a conta
      await api.post('/cadastro', { nome, email, senha })
      
      // entrar logo a seguir
      await login(email, senha) 
      
    } catch (error: any) {
      setErro(error.response?.data?.mensagem || 'Erro ao criar conta')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <main className="min-h-screen w-full flex flex-col justify-center items-center bg-cizento">
      <section className="w-full max-w-[460px] p-[10px] flex flex-col gap-1.5">
        <h1 className="text-center text-3xl">Criação da Conta</h1>
        <p className="text-center mb-[10px] text-xs text-itext">
          Cria a tua conta para continuar
        </p>

        {erro && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-sm text-center">
            {erro}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
          <label htmlFor="nome" className="flex flex-col gap-1.5">
            <span className="text-sm text-itext">Nome</span>
            <input
              type="text"
              name="nome"
              id="nome"
              className="px-4 text-base font-normal w-full h-10 bg-inp border border-cizento rounded-lg placeholder:text-itext focus:border-dour focus:outline-none"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
            />
          </label>

          <label htmlFor="email" className="flex flex-col gap-1.5">
            <span className="text-sm text-itext">Email</span>
            <input
              type="email"
              name="email"
              id="email"
              className="px-4 text-base font-normal w-full h-10 bg-inp border border-cizento rounded-lg placeholder:text-itext focus:border-dour focus:outline-none"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label htmlFor="senha" className="flex flex-col gap-1.5">
            <span className="text-sm text-itext">Senha</span>
            <input
              type="password"
              name="senha"
              id="senha"
              className="px-4 text-base font-normal w-full h-10 bg-inp border border-cizento rounded-lg placeholder:text-itext focus:border-dour focus:outline-none"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </label>

          <label htmlFor="confirmar" className="flex flex-col gap-1.5">
            <span className="text-sm text-itext">Confirmar senha</span>
            <input
              type="password"
              name="confirmar"
              id="confirmar"
              className="px-4 text-base font-normal w-full h-10 bg-inp border border-cizento rounded-lg placeholder:text-itext focus:border-dour focus:outline-none"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              required
            />
          </label>

          <button
            type="submit"
            disabled={carregando}
            className="h-10 w-full font-semibold bg-dour border-0 rounded-lg focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {carregando ? 'Cadastrando...' : 'Cadastrar'}
          </button>
        </form>

        <p className="text-center text-itext my-2">ou</p>

        <button
          type="button"
          onClick={() => alert('Cadastro com Facebook em breve!')}
          className="h-12 w-full border-0 rounded-lg bg-inp flex items-center justify-center gap-2 hover:bg-white transition-colors"
        >
          <FaFacebookF size={20} className="text-[#1877F2]" />
          Criar conta com Facebook
        </button>

        <button
          type="button"
          onClick={() => alert('Cadastro com Google em breve!')}
          className="h-12 my-2 w-full border-0 rounded-lg bg-inp flex items-center justify-center gap-4 hover:bg-white transition-colors"
        >
          <FcGoogle size={20} />
          Criar conta com Google
        </button>

        <p className="text-center text-itext mt-4">
          Já tens uma conta?{' '}
          <Link
            href="/"
            className="text-dour underline-offset-2 hover:decoration-dour font-semibold"
          >
            Entrar
          </Link>
        </p>
      </section>
    </main>
  )
}