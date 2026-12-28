'use client'

import { useEffect, useState } from 'react'
import Alerta from '@/components/ui/Alerta'
import Botao from '@/components/ui/Botao'
import CampoSenha from '@/components/ui/CampoSenha'
import Carregando from '@/components/ui/Carregando'
import Etiqueta from '@/components/ui/Etiqueta'
import { formatarData } from '@/lib/formatos'
import { useGuardar } from '@/lib/guardar'
import { t } from '@/lib/idioma'
import { nomeNavegador } from '@/lib/navegador'
import { mensagemErro } from '@/services/api'
import { listarSessoes, mudarSenha, terminarOutrasSessoes } from '@/services/perfil'
import type { Sessao } from '@/types'
import { BotaoGuardar, Seccao } from './Seccao'

const vazio = { atual: '', nova: '', repetir: '' }

export default function Seguranca() {
  const [form, setForm] = useState(vazio)
  const [sessoes, setSessoes] = useState<Sessao[] | null>(null)
  const [versao, setVersao] = useState(0)
  const [erroSessoes, setErroSessoes] = useState('')
  const { setErro, mudou, guardar, ...estado } = useGuardar('Não foi possível mudar a senha.')

  useEffect(() => {
    let ativo = true
    listarSessoes()
      .then((s) => ativo && setSessoes(s))
      .catch((e) => ativo && setErroSessoes(mensagemErro(e, 'Não foi possível carregar as sessões.')))
    return () => { ativo = false }
  }, [versao])

  const campo = (nome: keyof typeof form) => ({
    value: form[nome],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => { mudou(); setForm({ ...form, [nome]: e.target.value }) },
  })

  function submeter(e: React.FormEvent) {
    e.preventDefault()
    if (form.nova !== form.repetir) return setErro(t('As senhas novas não são iguais.'))
    guardar(async () => {
      await mudarSenha(form.atual, form.nova)
      setForm(vazio)
      setVersao((v) => v + 1)
    })
  }

  async function terminar() {
    setErroSessoes('')
    try {
      await terminarOutrasSessoes()
      setVersao((v) => v + 1)
    } catch (e) {
      setErroSessoes(mensagemErro(e, 'Não foi possível terminar as sessões.'))
    }
  }

  return (
    <Seccao titulo={t('Segurança')} texto={t('Muda a tua senha e vê onde tens a sessão aberta.')}>
      <form onSubmit={submeter} className="caixa-movel entra p-6 space-y-4 bg-white rounded-xl">
        <h3 className="font-semibold text-gray-900">{t('Mudar a senha')}</h3>
        <CampoSenha rotulo={t('Senha atual')} autoComplete="current-password" {...campo('atual')} required />
        <CampoSenha rotulo={t('Senha nova (mínimo 8 caracteres)')} autoComplete="new-password" minLength={8} maxLength={72} {...campo('nova')} required />
        <CampoSenha rotulo={t('Repetir a senha nova')} autoComplete="new-password" {...campo('repetir')} required />
        <p className="text-xs text-gray-600">{t('Ao mudar a senha, as outras sessões são terminadas.')}</p>
        <BotaoGuardar {...estado} texto={t('Mudar senha')} />
      </form>

      <div className="caixa-movel entra p-6 space-y-4 bg-white rounded-xl">
        <h3 className="font-semibold text-gray-900">{t('Onde tens a sessão aberta')}</h3>
        <Alerta>{erroSessoes}</Alerta>
        {!sessoes && !erroSessoes && <Carregando />}
        <ul className="divide-y divide-gray-200">
          {sessoes?.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-sm font-medium text-gray-900">{nomeNavegador(s.navegador)}</p>
                <p className="text-xs text-gray-600">{t('Entrou em {entrada}, visto em {visto}', { entrada: formatarData(s.criada_em), visto: formatarData(s.vista_em) })}</p>
              </div>
              {s.atual && <Etiqueta texto="Esta sessão" cor="bg-green-100 text-green-800" />}
            </li>
          ))}
        </ul>
        {sessoes && sessoes.length > 1 && <Botao variante="secundario" onClick={terminar} className="w-full">{t('Terminar as outras sessões')}</Botao>}
      </div>
    </Seccao>
  )
}
