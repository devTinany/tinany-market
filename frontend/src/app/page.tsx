'use client'

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FaFacebookF } from "react-icons/fa";
import { FcGoogle } from "react-icons/fc";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregandoLogin, setCarregandoLogin] = useState(false);

  const { login, usuario, carregando: authCarregando } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authCarregando && usuario) {
      console.log("Utilizador já logado, a redirecionar...");
      router.push("/dashboard");
    }
  }, [usuario, authCarregando, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    
    setErro("");
    setCarregandoLogin(true);

    try {
      await login(email, senha);
    } catch (error: any) {
      // mensagem de erro
      const mensagemErro = error.response?.data?.mensagem || error.message || "Erro ao fazer login. Verifica o console (F12).";
      setErro(mensagemErro);
    } finally {
      setCarregandoLogin(false);
    }
  }

  if (authCarregando) {
    return (
      <main className="bg-cizento min-h-screen w-full flex flex-col justify-center items-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-dour"></div>
      </main>
    );
  }

  return (
    <main className="bg-cizento min-h-screen w-full flex flex-col justify-center items-center">
      <section className="w-full max-w-[460px] p-[10px] flex flex-col gap-1.5">
        <h1 className="text-center text-3xl">Seja bem-vindo!</h1>
        <p className="text-center mb-[10px] text-xs text-itext">Por favor, faça login para continuar</p>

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
          
          <label htmlFor="senha" className="flex flex-col gap-1.5">
            <input 
              className="my-2 px-4 text-base font-normal bg-inp border border-cizento rounded-lg placeholder:text-itext focus:border-dour focus:outline-none h-10 w-full"
              type="password"
              name="senha"
              id="senha"
              placeholder="Senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </label>

          <button 
            className="h-10 w-full font-semibold bg-dour border-0 rounded-lg focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed" 
            type="submit"
            disabled={carregandoLogin}
          >
            {carregandoLogin ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="text-center text-itext my-2">ou</p>
        
        <button className="h-12 w-full border-0 rounded-lg bg-inp flex items-center justify-center gap-2" type="button">
          <FaFacebookF size={20} className="text-[#1877F2]"/> Adicionar conta do Facebook
        </button>
        
        <button className="h-12 my-2 w-full border-0 rounded-lg bg-inp flex items-center justify-center gap-4" type="button">
          <FcGoogle size={20}/> Adicionar conta do Google
        </button>

        <Link href="/recuperacao" className="my-2 text-[#1877F2] relative w-fit self-center after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-[#1877F2] hover:after:w-full after:transition-all after:duration-300">Esqueceste a tua palavra-passe?</Link>

        <p className="text-center text-itext">
          Não tens uma conta? <Link className="text-dour underline-offset-2 hover:decoration-dour relative w-fit after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-dour hover:after:w-full after:transition-all after:duration-300" href="/cadastro">Cadastra-te</Link>
        </p>
      </section>
    </main>
  );
}