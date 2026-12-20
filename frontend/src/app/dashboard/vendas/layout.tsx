import { VendasProvider } from '@/context/vendas'

export default function VendasLayout({ children }: { children: React.ReactNode }) {
  return <VendasProvider>{children}</VendasProvider>
}
