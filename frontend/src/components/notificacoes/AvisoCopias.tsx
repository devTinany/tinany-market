'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { t } from '@/lib/idioma'
import { verCopias } from '@/services/copias'

// so aparece ao admin, quando as copias de seguranca estao paradas
export default function AvisoCopias() {
  const [parado, setParado] = useState(false)

  useEffect(() => {
    let ativo = true
    verCopias().then((c) => ativo && setParado(c.falhou || c.extra_falhou || c.atrasada)).catch(() => {})
    return () => { ativo = false }
  }, [])

  if (!parado) return null
  return (
    <p className="px-4 py-3 text-sm rounded-lg bg-amber-100 text-amber-900">
      {t('As cópias de segurança precisam de atenção.')}{' '}
      <Link href="/dashboard/settings?ver=copias" className="font-semibold underline">{t('Ver cópias')}</Link>
    </p>
  )
}
