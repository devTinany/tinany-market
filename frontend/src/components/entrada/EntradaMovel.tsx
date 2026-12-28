'use client'

import { useRef, useState } from 'react'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { t } from '@/lib/idioma'
import { useRecuperacao } from '@/lib/recuperacao'
import Simbolo from './Simbolo'
import './entrada.css'

type Fase = 'login' | 'entrar' | 'negado' | 'codigo' | 'verificar' | 'errado' | 'nova' | 'pronto'

interface EntradaMovelProps {
  // devolve o erro, ou texto vazio quando entrou
  onEntrar: (email: string, senha: string) => Promise<string>
  onPronto: () => void
  demo: { email: string; senha: string } | null
}

const pausa = (ms: number) => new Promise((feito) => setTimeout(feito, ms))
// tracos de varias larguras, como um codigo de barras; um em cada sete e dourado
const tracos: { x: number; largura: number; altura: number; dourado: boolean }[] = []
for (let x = 0, n = 0; x < 390; n++) {
  const largura = [3, 7, 2, 11, 4, 6, 2, 9][(n * 5) % 8]
  tracos.push({ x, largura, altura: 150 + ((n * 37) % 90), dourado: n % 7 === 3 })
  x += largura + [5, 3, 8, 4, 6][n % 5]
}

export default function EntradaMovel({ onEntrar, onPronto, demo }: EntradaMovelProps) {
  const [fase, setFase] = useState<Fase>('login')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [repetir, setRepetir] = useState('')
  const [codigo, setCodigo] = useState('')
  const [ver, setVer] = useState(false)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [mudou, setMudou] = useState(false)
  const campoEmail = useRef<HTMLInputElement>(null)
  const campoCodigo = useRef<HTMLInputElement>(null)
  const recuperacao = useRecuperacao()

  async function entrar(comEmail: string, comSenha: string) {
    setErro('')
    setCodigo('')
    setOcupado(true)
    setFase('entrar')
    // a roda da pelo menos uma volta, para nao piscar
    const [falhou] = await Promise.all([onEntrar(comEmail, comSenha), pausa(1300)])
    if (falhou) {
      setErro(falhou)
      setFase('negado')
      await pausa(1500)
      setFase('login')
      setOcupado(false)
      return
    }
    setFase('pronto')
    await pausa(1100)
    onPronto()
  }

  async function pedirCodigo() {
    if (!campoEmail.current?.checkValidity()) {
      setErro(t('Escreve o teu email para receberes o código.'))
      campoEmail.current?.focus()
      return
    }
    setErro('')
    if (await recuperacao.pedir(email)) {
      setCodigo('')
      setFase('codigo')
      setTimeout(() => campoCodigo.current?.focus(), 900)
    }
  }

  async function escreverCodigo(texto: string) {
    const novo = texto.replace(/\D/g, '').slice(0, 6)
    setCodigo(novo)
    recuperacao.limparErro()
    if (novo.length < 6) return
    campoCodigo.current?.blur()
    setFase('verificar')
    // a roda da pelo menos uma volta, para nao piscar
    const [certo] = await Promise.all([recuperacao.confirmar(email, novo), pausa(1300)])
    if (certo) {
      setSenha('')
      setRepetir('')
      setFase('nova')
      return
    }
    setFase('errado')
    await pausa(1500)
    setCodigo('')
    setFase('codigo')
    campoCodigo.current?.focus()
  }

  async function guardarSenha(e: React.FormEvent) {
    e.preventDefault()
    if (!await recuperacao.guardar(senha, repetir)) return
    setMudou(true)
    await entrar(email, senha)
  }

  function voltar() {
    recuperacao.limparErro()
    setErro('')
    setFase('login')
  }

  // entrar usa a mesma animacao do codigo
  const aVerificar = fase === 'entrar' || fase === 'verificar'
  const falhou = fase === 'negado' || fase === 'errado'
  const noCodigo = fase === 'codigo' || aVerificar || falhou
  const parte = (aberta: boolean, nome: string) => ({ className: `parte ${nome} ${aberta ? 'aberta' : ''}`, inert: !aberta })
  const erroLogin = erro || (fase === 'login' ? recuperacao.erro : '')

  return (
    <main className="entrada" data-fase={aVerificar ? 'verificar' : falhou ? 'errado' : fase}>
      <div className="cimo">
        <svg className="barras" viewBox="0 0 390 240" preserveAspectRatio="none" aria-hidden>
          {tracos.map((traco, i) => <rect key={i} x={traco.x} width={traco.largura} height={traco.altura} className={traco.dourado ? 'dourado' : ''} style={{ animationDelay: `-${((i * 0.37) % 4).toFixed(2)}s` }} />)}
        </svg>
        <div className="marca"><Simbolo /> Tinany Market</div>
        <div className="titulo">
          <h1>{t('Bem-vindo de volta.')}</h1>
          <p>{t('Entra para veres as vendas de hoje.')}</p>
        </div>
        <svg className="aba" viewBox="0 0 128 88" preserveAspectRatio="none" aria-hidden><path d="M0 0l64 50L128 0M0 88l48-50M128 88L80 38" /></svg>
        <Simbolo className="selo" />
      </div>

      <form {...parte(fase === 'login', 'p-login')} onSubmit={(e) => { e.preventDefault(); entrar(email, senha) }}>
        {erroLogin && <p role="alert" className="mb-3 erro">{erroLogin}</p>}
        <label className="rotulo" htmlFor="email">{t('Email')}</label>
        <div className="caixa"><Mail size={20} aria-hidden /><input ref={campoEmail} id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <label className="rotulo" htmlFor="senha">{t('Senha')}</label>
        <div className="caixa !mb-1">
          <Lock size={20} aria-hidden /><input id="senha" type={ver ? 'text' : 'password'} autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
          <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? t('Esconder a senha') : t('Mostrar a senha')} className="p-2 -mr-2">{ver ? <EyeOff size={20} /> : <Eye size={20} />}</button>
        </div>
        <div className="mb-2 text-right"><button type="button" onClick={pedirCodigo} disabled={recuperacao.ocupado} className="ligacao">{t('Esqueceste a tua palavra-passe?')}</button></div>
        <button type="submit" disabled={ocupado} className="bt cheio">{ocupado ? t('Entrando...') : t('Entrar')}</button>
        {demo && <button type="button" disabled={ocupado} onClick={() => entrar(demo.email, demo.senha)} className="bt contorno">{t('Entrar como visitante')}</button>}
        <p className="mt-4 text-sm text-center">{t('Não tens uma conta? Pede ao administrador.')}</p>
      </form>

      <div {...parte(noCodigo, 'p-codigo')}>
        <h1>{fase === 'entrar' ? t('A verificar os dados') : fase === 'verificar' ? t('A verificar o código') : falhou ? t('Tenta outra vez') : t('Vê o teu email')}</h1>
        {/* o servidor nao diz se a conta existe */}
        {falhou
          ? <p role="alert" className="erro">{fase === 'negado' ? erro : recuperacao.erro}</p>
          : fase === 'entrar' ? <p>{t('Só um momento...')}</p> : <p className="break-words">{t('Se houver uma conta com este email, o código já vai a caminho:')} <strong>{email}</strong></p>}
        <div className="casas">
          {[0, 1, 2, 3, 4, 5].map((n) => (
            <div key={n} className={`casa ${n === codigo.length ? 'vez' : ''}`} style={{ '--n': n } as React.CSSProperties}>{codigo[n] && <span>{codigo[n]}</span>}</div>
          ))}
          <input ref={campoCodigo} value={codigo} onChange={(e) => escreverCodigo(e.target.value)} readOnly={fase !== 'codigo'} inputMode="numeric" autoComplete="one-time-code" aria-label={t('Código de 6 números')} />
        </div>
        {fase === 'codigo' && (
          <>
            {recuperacao.erro && <p role="alert" className="erro">{recuperacao.erro}</p>}
            <button type="button" onClick={pedirCodigo} disabled={recuperacao.faltam > 0 || recuperacao.ocupado} className="ligacao">
              {recuperacao.faltam > 0 ? t('Pedir outro código em {n}s', { n: recuperacao.faltam }) : t('Pedir outro código')}
            </button>
            <br />
            <button type="button" onClick={voltar} className="ligacao">{t('Voltar ao login')}</button>
          </>
        )}
      </div>

      <form {...parte(fase === 'nova', 'p-nova')} onSubmit={guardarSenha}>
        <h1 className="text-center">{t('Nova Senha')}</h1>
        <p className="mb-5 text-center">{t('Escolhe uma senha com pelo menos 8 caracteres')}</p>
        {fase === 'nova' && recuperacao.erro && <p role="alert" className="mb-3 text-center erro">{recuperacao.erro}</p>}
        <label className="rotulo" htmlFor="nova">{t('Senha nova')}</label>
        <div className="caixa"><Lock size={20} aria-hidden /><input id="nova" type="password" autoComplete="new-password" minLength={8} maxLength={72} value={fase === 'nova' ? senha : ''} onChange={(e) => setSenha(e.target.value)} required /></div>
        <label className="rotulo" htmlFor="repetir">{t('Repetir a senha')}</label>
        <div className="caixa"><Lock size={20} aria-hidden /><input id="repetir" type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} required /></div>
        <button type="submit" disabled={recuperacao.ocupado || ocupado} className="bt cheio">{recuperacao.ocupado || ocupado ? t('A guardar...') : t('Guardar e entrar')}</button>
        <button type="button" onClick={voltar} className="block mx-auto mt-3 ligacao">{t('Voltar ao login')}</button>
      </form>

      <div {...parte(fase === 'pronto', 'p-pronto')} role="status">
        <h1>{mudou ? t('Senha alterada') : t('Bem-vindo de volta.')}</h1>
        <p>{t('A abrir a loja...')}</p>
        <div className="certo"><svg width="42" height="42" viewBox="0 0 24 24" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></div>
      </div>
    </main>
  )
}
