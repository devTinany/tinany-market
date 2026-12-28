'use client'

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Abertura from "@/components/entrada/Abertura";
import EntradaMovel from "@/components/entrada/EntradaMovel";
import { useAuth } from "@/context/AuthContext";
import { t } from "@/lib/idioma";
import { useTelemovel } from "@/lib/telemovel";
import { mensagemErro } from "@/services/api";

// so no site de demonstracao
const demoEmail = process.env.NEXT_PUBLIC_DEMO_EMAIL;
const demoSenha = process.env.NEXT_PUBLIC_DEMO_SENHA;

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregandoLogin, setCarregandoLogin] = useState(false);

  const { login, usuario, carregando: authCarregando } = useAuth();
  const router = useRouter();
  const telemovel = useTelemovel();
  // no telemovel a animacao acaba antes de mudar de pagina
  const aDespedir = useRef(false);
  const [aAbrir, setAAbrir] = useState(true);

  // a abertura do telemovel so se ve uma vez em cada visita
  useEffect(() => {
    const espera = setTimeout(() => {
      sessionStorage.setItem("aberto", "1");
      setAAbrir(false);
    }, sessionStorage.getItem("aberto") ? 0 : 1700);
    return () => clearTimeout(espera);
  }, []);

  useEffect(() => {
    if (!authCarregando && usuario && !aDespedir.current) {
      router.push("/dashboard");
    }
  }, [usuario, authCarregando, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await entrar(email, senha);
  }

  async function entrar(comEmail: string, comSenha: string) {
    setErro("");
    setCarregandoLogin(true);

    try {
      await login(comEmail, comSenha);
    } catch (error) {
      setErro(mensagemErro(error, "Erro ao fazer login."));
    } finally {
      setCarregandoLogin(false);
    }
  }

  async function entrarMovel(comEmail: string, comSenha: string) {
    aDespedir.current = true;
    try {
      await login(comEmail, comSenha);
      return "";
    } catch (error) {
      aDespedir.current = false;
      return mensagemErro(error, "Erro ao fazer login.");
    }
  }

  // sempre no mesmo sitio, para a animacao nao recomecar
  const abertura = <div key="abertura" className="md:hidden"><Abertura aSair={!aAbrir} /></div>;

  if (authCarregando) {
    return (
      <>
      {abertura}
      <main className="bg-cizento min-h-screen w-full flex flex-col justify-center items-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-dour"></div>
      </main>
      </>
    );
  }

  if (telemovel) {
    const demo = demoEmail && demoSenha ? { email: demoEmail, senha: demoSenha } : null;
    return <>{abertura}<EntradaMovel onEntrar={entrarMovel} onPronto={() => router.push("/dashboard")} demo={demo} /></>;
  }

  return (
    <main className="bg-cizento min-h-screen w-full flex flex-col justify-center items-center">
      <section className="w-full max-w-[460px] p-[10px] flex flex-col gap-1.5">
        <h1 className="text-center text-3xl">{t('Seja bem-vindo!')}</h1>
        <p className="text-center mb-[10px] text-xs text-itext">{t('Por favor, faça login para continuar')}</p>

        {erro && (
          <div role="alert" className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-sm text-center">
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
              placeholder={t('Email')}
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
              placeholder={t('Senha')}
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
            {carregandoLogin ? t('Entrando...') : t('Entrar')}
          </button>
        </form>

        <Link href="/recuperacao" className="my-2 text-[#1877F2] relative w-fit self-center after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-0 after:bg-[#1877F2] hover:after:w-full after:transition-all after:duration-300">{t('Esqueceste a tua palavra-passe?')}</Link>

        <p className="text-center text-itext">
          {t('Não tens uma conta? Pede ao administrador.')}
        </p>

        {demoEmail && demoSenha && (
          <button
            className="mt-4 h-10 w-full font-semibold border border-dour rounded-lg hover:bg-dour disabled:opacity-50 disabled:cursor-not-allowed"
            type="button"
            disabled={carregandoLogin}
            onClick={() => entrar(demoEmail, demoSenha)}
          >
            {t('Entrar como visitante')}
          </button>
        )}
      </section>
    </main>
  );
}