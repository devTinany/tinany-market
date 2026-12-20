'use client'

import { useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { t } from '@/lib/idioma'
import Campo from './Campo'

export default function CampoSenha(props: InputHTMLAttributes<HTMLInputElement> & { rotulo: string }) {
  const [ver, setVer] = useState(false)
  return (
    <Campo
      {...props}
      type={ver ? 'text' : 'password'}
      className="pr-10"
      extra={
        <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? t('Esconder a senha') : t('Mostrar a senha')} className="text-gray-600">
          {ver ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      }
    />
  )
}
