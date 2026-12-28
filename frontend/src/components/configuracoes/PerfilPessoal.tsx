'use client'

import { useEffect, useState } from 'react'
import { Camera, Trash2 } from 'lucide-react'
import Alerta from '@/components/ui/Alerta'
import Avatar from '@/components/ui/Avatar'
import Campo from '@/components/ui/Campo'
import Carregando from '@/components/ui/Carregando'
import { useAuth } from '@/context/AuthContext'
import { formatarData, formatarKz } from '@/lib/formatos'
import { useGuardar } from '@/lib/guardar'
import { t } from '@/lib/idioma'
import { mensagemErro } from '@/services/api'
import { buscarPerfil, enviarFoto, guardarPerfil, removerFoto } from '@/services/perfil'
import type { Perfil } from '@/types'
import { BotaoGuardar } from './Seccao'

const TIPOS = ['image/jpeg', 'image/png', 'image/webp']

function lerForm(p: Perfil) {
  const [nome, ...resto] = p.nome.split(' ')
  return {
    nome,
    apelido: resto.join(' '),
    email: p.email,
    telefone: p.telefone ?? '',
    data_nascimento: p.data_nascimento ?? '',
    genero: p.genero,
    localizacao: p.localizacao ?? '',
    codigo_postal: p.codigo_postal ?? '',
  }
}

export default function PerfilPessoal() {
  const { atualizarUsuario } = useAuth()
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [form, setForm] = useState<ReturnType<typeof lerForm> | null>(null)
  const [senha, setSenha] = useState('')
  const [erroFoto, setErroFoto] = useState('')
  const { setErro, mudou, guardar, ...estado } = useGuardar()

  useEffect(() => {
    let ativo = true
    buscarPerfil()
      .then((p) => {
        if (!ativo) return
        setPerfil(p)
        setForm(lerForm(p))
      })
      .catch((e) => ativo && setErro(mensagemErro(e, 'Não foi possível carregar o perfil.')))
    return () => { ativo = false }
  }, [setErro])

  if (!perfil || !form) return estado.erro ? <Alerta>{estado.erro}</Alerta> : <Carregando />

  function mudar(dados: Partial<ReturnType<typeof lerForm>>) {
    if (!form) return
    mudou()
    setForm({ ...form, ...dados })
  }

  const campo = (nome: Exclude<keyof typeof form, 'genero'>) => ({
    value: form[nome],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => mudar({ [nome]: e.target.value }),
  })
  const emailMudou = form.email.trim() !== perfil.email

  function submeter(e: React.FormEvent) {
    e.preventDefault()
    guardar(async () => {
      if (!form) return
      const { nome, apelido, ...resto } = form
      atualizarUsuario(await guardarPerfil({ ...resto, nome: `${nome.trim()} ${apelido.trim()}`.trim() }, senha))
      const novo = await buscarPerfil()
      setPerfil(novo)
      setForm(lerForm(novo))
      setSenha('')
    })
  }

  async function mudarFoto(acao: () => Promise<string | null>) {
    setErroFoto('')
    try {
      const imagem = await acao()
      setPerfil((p) => p && { ...p, imagem })
      atualizarUsuario({ imagem })
    } catch (e) {
      setErroFoto(mensagemErro(e, 'Não foi possível mudar a foto.'))
    }
  }

  function escolherFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const ficheiro = e.target.files?.[0]
    e.target.value = ''
    if (!ficheiro) return
    if (!TIPOS.includes(ficheiro.type)) return setErroFoto(t('A foto tem de ser JPG, PNG ou WEBP.'))
    if (ficheiro.size > 2 * 1024 * 1024) return setErroFoto(t('A foto não pode passar de 2 MB.'))
    mudarFoto(() => enviarFoto(ficheiro))
  }

  return (
    <div className="grid items-start gap-6 xl:grid-cols-3 [&>*]:min-w-0">
      <div className="caixa-movel entra p-6 space-y-5 bg-cizento rounded-xl">
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            <div className="flex items-center justify-center overflow-hidden text-4xl font-bold text-white rounded-full w-28 h-28 bg-gradient-to-br from-verde to-[#2d5a57]">
              <Avatar imagem={perfil.imagem}>{perfil.nome.charAt(0).toUpperCase()}</Avatar>
            </div>
            <label title={t('Mudar a foto')} className="absolute bottom-0 right-0 flex items-center justify-center w-8 h-8 text-white rounded-full shadow-lg cursor-pointer bg-dour hover:bg-[#9a7420] focus-within:ring-2 focus-within:ring-gray-900">
              <Camera size={14} />
              <input type="file" accept={TIPOS.join(',')} onChange={escolherFoto} aria-label={t('Mudar a foto')} className="sr-only" />
            </label>
          </div>
          {perfil.imagem && (
            <button type="button" onClick={() => mudarFoto(async () => { await removerFoto(); return null })} className="flex items-center gap-1.5 mt-2 text-xs font-semibold text-red-600 hover:underline"><Trash2 size={12} /> {t('Tirar foto')}</button>
          )}
          <h2 className="mt-3 text-lg font-bold text-gray-900 break-words">{perfil.nome}</h2>
          <p className="text-sm text-gray-600 capitalize">{t(perfil.nivel ?? 'Sem nível')}</p>
          <p className="text-xs text-gray-600">{perfil.caixa_desde ? t('Caixa aberto desde {data}', { data: formatarData(perfil.caixa_desde) }) : t('Caixa fechado')}</p>
        </div>
        <Alerta>{erroFoto}</Alerta>
        <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-300">
          <div className="text-center">
            <dd className="text-lg font-bold text-gray-900 break-words">{formatarKz(perfil.total_mes)}</dd>
            <dt className="text-xs text-gray-600">{t('Vendido este mês')}</dt>
          </div>
          <div className="text-center border-l border-gray-300">
            <dd className="text-lg font-bold text-gray-900">{perfil.vendas_mes}</dd>
            <dt className="text-xs text-gray-600">{t('Vendas este mês')}</dt>
          </div>
        </dl>
      </div>

      <form onSubmit={submeter} className="caixa-movel entra p-6 space-y-5 bg-white xl:col-span-2 rounded-xl">
        <h2 className="text-lg font-bold text-gray-900">{t('Informações pessoais')}</h2>
        <div className="flex gap-6" role="radiogroup" aria-label={t('Género')}>
          {(['masculino', 'feminino'] as const).map((g) => (
            <label key={g} className="flex items-center gap-2 text-sm text-gray-700 capitalize cursor-pointer">
              <input type="radio" name="genero" checked={form.genero === g} onChange={() => mudar({ genero: g })} className="w-4 h-4 accent-dour" /> {t(g)}
            </label>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo={t('Nome')} {...campo('nome')} maxLength={50} required />
          <Campo rotulo={t('Apelido')} {...campo('apelido')} maxLength={49} />
        </div>
        <Campo rotulo={t('Email')} type="email" {...campo('email')} maxLength={150} required />
        {emailMudou && <Campo rotulo={t('Senha atual, para confirmar o novo email')} type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo={t('Telefone')} type="tel" placeholder="+244 900 000 000" {...campo('telefone')} maxLength={20} />
          <Campo rotulo={t('Data de nascimento')} type="date" min="1900-01-01" {...campo('data_nascimento')} />
          <Campo rotulo={t('Localização')} placeholder={t('Luanda, Angola')} {...campo('localizacao')} maxLength={150} />
          <Campo rotulo={t('Código postal')} {...campo('codigo_postal')} maxLength={20} />
        </div>
        <BotaoGuardar {...estado} />
      </form>
    </div>
  )
}
