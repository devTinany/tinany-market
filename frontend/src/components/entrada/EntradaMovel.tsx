'use client'

import { useEntradaMovel } from '@/lib/entradaMovel'
import { t } from '@/lib/idioma'
import Cimo from './Cimo'
import PassoCodigo from './PassoCodigo'
import PassoLogin from './PassoLogin'
import PassoNovaSenha from './PassoNovaSenha'
import './entrada.css'

interface EntradaMovelProps {
  // devolve o erro, ou texto vazio quando entrou
  onEntrar: (email: string, senha: string) => Promise<string>
  onPronto: () => void
  demo: { email: string; senha: string } | null
}

export default function EntradaMovel({ onEntrar, onPronto, demo }: EntradaMovelProps) {
  const {
    fase, email, setEmail, senha, setSenha, repetir, setRepetir, codigo, erro, ocupado, mudou,
    campoEmail, campoCodigo, recuperacao, entrar, pedirCodigo, escreverCodigo, guardarSenha, voltar,
  } = useEntradaMovel(onEntrar, onPronto)

  // entrar usa a mesma animacao do codigo
  const aVerificar = fase === 'entrar' || fase === 'verificar'
  const falhou = fase === 'negado' || fase === 'errado'

  return (
    <main className="entrada" data-fase={aVerificar ? 'verificar' : falhou ? 'errado' : fase}>
      <Cimo />
      <PassoLogin
        aberta={fase === 'login'}
        email={email}
        senha={senha}
        erro={erro || (fase === 'login' ? recuperacao.erro : '')}
        ocupado={ocupado}
        aPedir={recuperacao.ocupado}
        demo={demo}
        campoEmail={campoEmail}
        onEmail={setEmail}
        onSenha={setSenha}
        onEntrar={entrar}
        onPedirCodigo={pedirCodigo}
      />
      <PassoCodigo
        aberta={fase === 'codigo' || aVerificar || falhou}
        falhou={falhou}
        fase={fase}
        email={email}
        codigo={codigo}
        erro={erro}
        recuperacao={recuperacao}
        campoCodigo={campoCodigo}
        onCodigo={escreverCodigo}
        onPedirCodigo={pedirCodigo}
        onVoltar={voltar}
      />
      <PassoNovaSenha
        aberta={fase === 'nova'}
        senha={senha}
        repetir={repetir}
        erro={recuperacao.erro}
        ocupado={recuperacao.ocupado || ocupado}
        onSenha={setSenha}
        onRepetir={setRepetir}
        onGuardar={guardarSenha}
        onVoltar={voltar}
      />
      <div className={`parte p-pronto ${fase === 'pronto' ? 'aberta' : ''}`} inert={fase !== 'pronto'} role="status">
        <h1>{mudou ? t('Senha alterada') : t('Bem-vindo de volta.')}</h1>
        <p>{t('A abrir a loja...')}</p>
        <div className="certo"><svg width="42" height="42" viewBox="0 0 24 24" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></div>
      </div>
    </main>
  )
}
