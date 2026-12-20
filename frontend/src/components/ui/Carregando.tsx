import { t } from '@/lib/idioma'

export default function Carregando() {
  return (
    <div role="status" suppressHydrationWarning aria-label={t('A carregar')} className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-2 border-dour border-t-transparent rounded-full animate-spin" />
    </div>
  )
}
